import os
import json
import time
import urllib.request
import urllib.error
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime

TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "").strip()
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
OUTPUT_PATH = "public/data/ai-radar.json"
BJ_TZ = timezone(timedelta(hours=8))

# 7 路全网定向抓取：(category, query, days_window) — 移除 site:x.com 防止被爬虫屏蔽
SEARCH_QUERIES = [
    ("model_release", "new AI model release open weights benchmark OpenAI Anthropic Claude Google Gemini DeepSeek Qwen Llama", 4),
    ("model_release", "new reasoning LLM release technical report HuggingFace weights launch architecture", 4),
    ("ai_chip", "vLLM SGLang TensorRT-LLM Triton TileLang KV cache quantization inference optimization benchmark", 5),
    ("ai_chip", "NVIDIA Blackwell Rubin AMD MI350 Ascend NPU TPU SambaNova Groq AI chip architecture EDA release", 5),
    ("ai_science", "AI proves mathematical theorem conjecture Lean 4 formal proof breakthrough arXiv Nature", 7),
    ("ai_science", "AI scientific discovery physics chemistry theorem proof verified OR unverified paper", 7),
    ("freebie", "AI coding tool IDE free tier Pro access open beta free API credits developers", 5),
]


def parse_bj_time(raw_str: str, now_bj: datetime) -> str:
    """纯 Python 解析源站发布时间并转为北京时间，严格拦截未来时间"""
    if not raw_str or not isinstance(raw_str, str):
        return ""
    s = raw_str.strip()
    dt = None
    try:
        dt = parsedate_to_datetime(s)
    except Exception:
        pass
    if dt is None:
        try:
            iso = s.replace("Z", "+00:00")
            dt = datetime.fromisoformat(iso)
        except Exception:
            return ""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    dt_bj = dt.astimezone(BJ_TZ)
    # 防未来时间拦截：如果源站时区写错导致超过当前时间，拒绝返回未来时间
    if dt_bj > now_bj + timedelta(minutes=10):
        return ""
    return dt_bj.strftime("%Y-%m-%d %H:%M")


def post_json(url, payload, headers=None, timeout=50):
    data = json.dumps(payload).encode("utf-8")
    req_headers = {"Content-Type": "application/json", "User-Agent": "SiliconNote-Bot"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def list_gemini_flash_models():
    """Query live Gemini models list via x-goog-api-key header as fallback."""
    url = "https://generativelanguage.googleapis.com/v1beta/models"
    req = urllib.request.Request(url, headers={"x-goog-api-key": GEMINI_API_KEY})
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        flash_models = []
        for m in data.get("models", []):
            methods = m.get("supportedGenerationMethods") or []
            name = (m.get("name") or "").replace("models/", "")
            if "generateContent" in methods and "flash" in name.lower():
                flash_models.append(name)
        return flash_models
    except Exception:
        return []


def call_gemini_with_fallback(payload):
    """使用 x-goog-api-key 请求头并支持快速模型自动降级重试，避免 503/超时导致任务失败"""
    models = [
        "gemini-2.5-flash",
        "gemini-3.8-flash",
        "gemini-3.7-flash",
        "gemini-3.8-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-2.0-flash",
    ]
    tried = set()
    last_err = None

    def try_models(model_list):
        nonlocal last_err
        for model in model_list:
            if not model or model in tried:
                continue
            tried.add(model)
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            for attempt in range(2):
                try:
                    return post_json(
                        url,
                        payload,
                        headers={"x-goog-api-key": GEMINI_API_KEY},
                        timeout=60,
                    )
                except urllib.error.HTTPError as e:
                    body = ""
                    try:
                        body = e.read().decode("utf-8", errors="ignore")[:300]
                    except Exception:
                        pass
                    last_err = e
                    print(f"[Warn] Gemini {model} attempt {attempt + 1} HTTP {e.code}: {body}")
                    if e.code in (429, 500, 502, 503, 504) and attempt == 0:
                        time.sleep(3)
                        continue
                    if e.code in (400, 404, 429, 500, 502, 503, 504):
                        break
                    raise
                except Exception as e:
                    last_err = e
                    print(f"[Warn] Gemini {model} attempt {attempt + 1} failed: {e}")
                    if attempt == 0:
                        time.sleep(3)
                        continue
                    break
        return None

    res = try_models(models)
    if res is not None:
        return res

    discovered = list_gemini_flash_models()
    if discovered:
        res = try_models(discovered)
        if res is not None:
            return res

    raise RuntimeError(f"All Gemini models failed: {last_err}")


def enrich_open_model_spec(hf_repo: str):
    """自动拉取开源模型 HuggingFace config.json 并算出核心物理参数，供前端一键送入芯片天梯"""
    if not hf_repo or "/" not in hf_repo:
        return None
    url = f"https://huggingface.co/{hf_repo}/raw/main/config.json"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "SiliconNote-Bot"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            cfg = json.loads(resp.read().decode("utf-8"))
        L = cfg.get("num_hidden_layers", 0)
        H = cfg.get("hidden_size", 0)
        Nq = cfg.get("num_attention_heads", 1)
        Nkv = cfg.get("num_key_value_heads", Nq)
        head_dim = cfg.get("head_dim", H // max(Nq, 1))
        experts = cfg.get("num_local_experts") or cfg.get("n_routed_experts") or 1
        kv_bytes_bf16 = 2 * L * Nkv * head_dim * 2
        keys = [
            "num_hidden_layers",
            "hidden_size",
            "intermediate_size",
            "num_attention_heads",
            "num_key_value_heads",
            "vocab_size",
            "num_local_experts",
            "num_experts_per_tok",
            "max_position_embeddings",
        ]
        return {
            "is_open_weight": True,
            "hf_repo": hf_repo,
            "is_moe": experts > 1,
            "num_layers": L,
            "hidden_size": H,
            "gqa_ratio": round(Nq / max(Nkv, 1), 1),
            "kv_kb_per_token_bf16": round(kv_bytes_bf16 / 1024, 2),
            "max_context": cfg.get("max_position_embeddings", 0),
            "raw_config": {k: cfg[k] for k in keys if k in cfg},
        }
    except Exception:
        return None


def fetch_tavily_news(now_bj: datetime):
    raw_items = []
    url_to_time = {}
    seen_urls = set()
    for cat, query, days_window in SEARCH_QUERIES:
        payload = {
            "api_key": TAVILY_API_KEY,
            "query": query,
            "search_depth": "basic",
            "topic": "general",
            "days": days_window,
            "max_results": 6,
            "include_images": True,
        }
        try:
            res = post_json("https://api.tavily.com/search", payload, timeout=40)
            images = res.get("images", [])
            for idx, r in enumerate(res.get("results", [])):
                u = (r.get("url") or "").strip()
                if not u or u in seen_urls:
                    continue
                seen_urls.add(u)
                parsed_t = parse_bj_time(r.get("published_date", ""), now_bj)
                url_to_time[u] = parsed_t
                url_to_time[u.rstrip("/")] = parsed_t
                img = images[idx] if idx < len(images) else ""
                if isinstance(img, dict):
                    img = img.get("url", "")
                raw_items.append(
                    {
                        "suggested_category": cat,
                        "title": r.get("title", ""),
                        "url": u,
                        "published_at_parsed": parsed_t,
                        "content": (r.get("content") or "")[:650],
                        "image_url": img if str(img).startswith("http") else "",
                    }
                )
        except Exception as e:
            print(f"[Warn] Tavily failed for {cat}: {e}")
    return raw_items, url_to_time


def summarize_with_gemini(raw_items, url_to_time, now_bj: datetime):
    bj_time = now_bj.strftime("%Y-%m-%d %H:%M (UTC+8)")
    prompt = f"""你是一名极其严谨的 AI 科技与科学情报官。请从以下原始素材中去重精选 10~12 条高信噪比资讯，输出合法 JSON（禁止 Markdown 代码块）：
- 新模型发布与架构突破（category="model_release"）：3~4 条
- AI 芯片与推理优化（category="ai_chip"）：3~4 条
- 学术界 AI 命题证明与科学突破（category="ai_science"）：2~3 条（覆盖数学、物理、化学、生物等学科中通过 AI 证明的命题、定理或科学发现）
- 免费工具羊毛与开发者福利（category="freebie"）：1~2 条

硬性核验与过滤红线：
1. 学术命题与重磅宣称必须严格核验真伪：
   - 经 Lean/Coq 形式化验证、Nature/Science 顶刊或权威官方实锤的标 verification="official"；
   - 刚发布在 arXiv 等平台尚未同行评审的标 verification="preprint"；
   - 仅社媒/厂商单方宣称但缺乏独立复核的标 verification="unverified"，并在摘要中客观说明待证实之处。
2. 彻底剔除娱乐八卦、搞笑玩梗、名人情绪口水战和低质震惊体！
3. verification 仅允许："official" | "freebie" | "preprint" | "unverified"。标题/摘要/标签中严禁任何 Emoji 表情。
4. 新模型自动解析字段：若为新模型发布，补充 `model_spec`（开源模型填 is_open_weight=true、hf_repo、params_summary、context_window；闭源模型填 is_open_weight=false、context_window、api_pricing、highlights）；其他新闻填 null。
5. source_url 必须原样保留输入素材中的原始 url，严禁改写或编造链接。

输出 JSON 结构：
{{
  "updated_at": "{bj_time}", "total_count": 10,
  "items": [{{
    "id": "radar-1", "category": "model_release | ai_chip | ai_science | freebie",
    "verification": "official | freebie | preprint | unverified",
    "title_zh": "精炼客观中文标题（28字内，无表情）", "summary_zh": "2~3 句硬核解读",
    "original_en": "1~2 句原汁原味英文原文摘录",
    "source_platform": "Official Blog | GitHub | arXiv | Nature | X (Twitter) | Tech Media",
    "author_handle": "@来源机构或媒体", "image_url": "有效图片链接或 ''",
    "source_url": "原始链接", "published_at": "", "tags": ["标签1", "标签2", "标签3"],
    "model_spec": null
  }}]
}}"""

    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": prompt
                        + "\n\n原始素材：\n"
                        + json.dumps(raw_items, ensure_ascii=False)
                    }
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.15,
        },
    }
    res = call_gemini_with_fallback(payload)
    parsed = json.loads(res["candidates"][0]["content"]["parts"][0]["text"])
    valid_v = {"official", "freebie", "preprint", "unverified"}
    valid_c = {"model_release", "ai_chip", "ai_science", "freebie"}
    cleaned = []
    for idx, it in enumerate(parsed.get("items", []), 1):
        if it.get("verification") not in valid_v:
            continue
        if it.get("category") not in valid_c:
            it["category"] = "ai_chip"
        it["id"] = f"radar-{idx:03d}"
        # 硬性用 Python 解析的真实发布时间覆盖，彻底杜绝 AI 编造未来时间
        src_url = (it.get("source_url") or "").strip()
        it["published_at"] = url_to_time.get(
            src_url, url_to_time.get(src_url.rstrip("/"), "")
        )
        spec = it.get("model_spec")
        if (
            isinstance(spec, dict)
            and spec.get("is_open_weight")
            and spec.get("hf_repo")
        ):
            enriched = enrich_open_model_spec(spec["hf_repo"])
            if enriched:
                spec.update(enriched)
        cleaned.append(it)
    parsed["items"] = cleaned
    parsed["updated_at"] = bj_time
    parsed["total_count"] = len(cleaned)
    return parsed


if __name__ == "__main__":
    if TAVILY_API_KEY and GEMINI_API_KEY:
        now_bj = datetime.now(BJ_TZ)
        raw, url_to_time = fetch_tavily_news(now_bj)
        if raw:
            digest = summarize_with_gemini(raw, url_to_time, now_bj)
            os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
            with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
                json.dump(digest, f, ensure_ascii=False, indent=2)
            print(f"[OK] Saved {digest['total_count']} items to {OUTPUT_PATH}")
