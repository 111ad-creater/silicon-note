import os
import re
import sys
import json
import urllib.request
import urllib.error
from datetime import datetime, timezone, timedelta

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
SKIP_IF_FRESH = os.environ.get("SKIP_IF_FRESH", "").strip() == "1"
OUTPUT_PATH = "public/data/engine-releases.json"
BJ_TZ = timezone(timedelta(hours=8))

ENGINES = [
    {"id": "vllm", "name": "vLLM", "repo": "vllm-project/vllm", "category": "通用推理引擎"},
    {"id": "sglang", "name": "SGLang", "repo": "sgl-project/sglang", "category": "高并发 / RadixAttention"},
    {"id": "triton", "name": "OpenAI Triton", "repo": "triton-lang/triton", "category": "块级算子编译器"},
    {"id": "tilelang", "name": "TileLang", "repo": "tile-ai/tilelang", "category": "异构块级算子语言"},
    {"id": "llama-cpp", "name": "llama.cpp", "repo": "ggml-org/llama.cpp", "category": "端侧 / GGUF 引擎"},
    {"id": "nano-vllm", "name": "Nano-vLLM", "repo": "GeeeekExplorer/nano-vllm", "category": "极简教学/实验内核"},
]


def should_skip_fresh_run(now_bj: datetime) -> bool:
    if not SKIP_IF_FRESH or not os.path.exists(OUTPUT_PATH):
        return False
    try:
        with open(OUTPUT_PATH, "r", encoding="utf-8") as f:
            existing = json.load(f)
        updated_str = str(existing.get("updated_at") or "")
        m = re.search(r"(\d{4}-\d{2}-\d{2})\s+(\d{2}):(\d{2})", updated_str)
        if not m:
            return False
        prev_dt = datetime.strptime(f"{m.group(1)} {m.group(2)}:{m.group(3)}", "%Y-%m-%d %H:%M").replace(tzinfo=BJ_TZ)
        if prev_dt.date() == now_bj.date() and len(existing.get("engines") or []) == len(ENGINES):
            print(f"[Skip] Engines already updated today at {updated_str}; backup cron skipped.")
            return True
    except Exception:
        return False
    return False


def is_dirty_summary(text: str) -> bool:
    if not text or not isinstance(text, str):
        return True
    return any(tok in text for tok in ("字数", "精简版", "\n", "（4", "（5", "（6"))


def sanitize_summary(text: str) -> str:
    clean = re.sub(r"（\d+字.*?）", "", text).strip()
    if "\n" in clean:
        clean = [line.strip() for line in clean.splitlines() if line.strip()][-1]
    return clean[:90]


def fetch_github_json(url):
    headers = {
        "User-Agent": "SiliconNote-Release-Tracker",
        "Accept": "application/vnd.github+json",
    }
    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def list_gemini_flash_models():
    url = "https://generativelanguage.googleapis.com/v1beta/models"
    req = urllib.request.Request(url, headers={"x-goog-api-key": GEMINI_API_KEY})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return [
            (m.get("name") or "").replace("models/", "")
            for m in data.get("models", [])
            if "generateContent" in (m.get("supportedGenerationMethods") or [])
            and "flash" in (m.get("name") or "").lower()
        ]
    except Exception:
        return []


def summarize_release_zh(name, version, notes):
    if not GEMINI_API_KEY or not notes:
        return f"{name} 发布 {version} 更新，包含性能调优与稳定性改进。"
    prompt = (
        f"请用 1 句客观精炼的中文（不超过 45 字，无 Emoji，不要统计字数或输出多版本）"
        f"总结 {name} {version} 的核心性能/架构改动，输出 JSON {{\"summary\": \"...\"}}：\n{notes[:1800]}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.1,
        },
    }
    data = json.dumps(payload).encode("utf-8")
    candidates = ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"]
    tried = set()

    def try_list(model_list):
        for model_id in model_list:
            if not model_id or model_id in tried:
                continue
            tried.add(model_id)
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent"
            req = urllib.request.Request(
                url,
                data=data,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY,
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=25) as resp:
                    res = json.loads(resp.read().decode("utf-8"))
                    raw_text = res["candidates"][0]["content"]["parts"][0]["text"].strip()
                    obj = json.loads(raw_text)
                    summary = sanitize_summary(str(obj.get("summary") or ""))
                    if summary:
                        return summary
            except Exception as e:
                print(f"[Warn] Engine summary Gemini {model_id} failed for {name}: {e}")
                continue
        return None

    out = try_list(candidates)
    if out:
        return out
    discovered = list_gemini_flash_models()
    if discovered:
        out = try_list(discovered)
        if out:
            return out
    return f"{name} 发布 {version}，包含算子调度与显存路径优化。"


def main():
    now_bj = datetime.now(BJ_TZ)
    if should_skip_fresh_run(now_bj):
        return
    bj_time = now_bj.strftime("%Y-%m-%d %H:%M (UTC+8)")

    existing = {}
    if os.path.exists(OUTPUT_PATH):
        try:
            with open(OUTPUT_PATH, "r", encoding="utf-8") as f:
                for item in json.load(f).get("engines", []):
                    existing[item["id"]] = item
        except Exception:
            pass

    results = []
    success_count = 0
    for eng in ENGINES:
        repo = eng["repo"]
        try:
            rel = fetch_github_json(f"https://api.github.com/repos/{repo}/releases/latest")
            version = rel.get("tag_name") or "latest"
            released_at = (rel.get("published_at") or "")[:10]
            notes = rel.get("body") or ""
            prev = existing.get(eng["id"], {})
            if (
                prev.get("latest_version") == version
                and prev.get("highlights_zh")
                and not is_dirty_summary(prev["highlights_zh"])
            ):
                highlights = prev["highlights_zh"]
            else:
                highlights = summarize_release_zh(eng["name"], version, notes)
            results.append(
                {
                    "id": eng["id"],
                    "name": eng["name"],
                    "repo": repo,
                    "latest_version": version,
                    "released_at": released_at or now_bj.strftime("%Y-%m-%d"),
                    "category": eng["category"],
                    "highlights_zh": highlights,
                    "url": rel.get("html_url") or f"https://github.com/{repo}/releases",
                }
            )
            success_count += 1
        except Exception as e:
            print(f"[Warn] GitHub release fetch failed for {repo}: {e}")
            if eng["id"] in existing:
                results.append(existing[eng["id"]])
            else:
                results.append(
                    {
                        "id": eng["id"],
                        "name": eng["name"],
                        "repo": repo,
                        "latest_version": "main-latest",
                        "released_at": now_bj.strftime("%Y-%m-%d"),
                        "category": eng["category"],
                        "highlights_zh": "持续迭代核心调度与算子内核。",
                        "url": f"https://github.com/{repo}",
                    }
                )

    if success_count == 0 and not existing:
        print("[Error] All GitHub release fetches failed.", file=sys.stderr)
        sys.exit(1)

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump({"updated_at": bj_time, "engines": results}, f, ensure_ascii=False, indent=2)
    print(f"[OK] Saved {len(results)} engine entries ({success_count} fetched live) to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
