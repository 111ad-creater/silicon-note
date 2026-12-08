import os
import re
import sys
import json
import time
import hashlib
import html as html_lib
import urllib.request
import urllib.error
import urllib.parse
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime

TAVILY_API_KEY = os.environ.get("TAVILY_API_KEY", "").strip()
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "").strip()
SKIP_IF_FRESH = os.environ.get("SKIP_IF_FRESH", "").strip() == "1"
OUTPUT_PATH = "public/data/ai-radar.json"
BJ_TZ = timezone(timedelta(hours=8))
MAX_AGE_DAYS = 14
RETENTION_DAYS = 90  # 滚动保留最近 3 个月（90 天）资讯

# (category, query, days_window, topic)
SEARCH_QUERIES = [
    ("model_release", "new AI model release open weights benchmark OpenAI Anthropic Claude Google Gemini DeepSeek Qwen Llama", 4, "news"),
    ("model_release", "new reasoning LLM release technical report HuggingFace weights launch architecture", 4, "general"),
    ("ai_chip", "vLLM SGLang TensorRT-LLM Triton TileLang KV cache quantization inference optimization", 5, "general"),
    ("ai_chip", "NVIDIA Blackwell Rubin AMD MI350 Ascend NPU TPU SambaNova Groq AI chip architecture release", 5, "news"),
    ("ai_science", "AI proves mathematical theorem conjecture Lean 4 formal proof breakthrough arXiv Nature", 7, "general"),
    ("ai_science", "AI scientific discovery physics chemistry theorem proof verified paper Nature Science", 7, "news"),
    ("freebie", "AI coding tool IDE free tier Pro access open beta free API credits developers", 5, "news"),
]

BLOCKED_URL_FRAGMENTS = (
    "release_history_and_timeline",
    "best-free-ai-coding-tools",
    "/tag/",
    "/category/",
)

BLOCKED_IMAGE_DOMAINS = (
    "lookaside.fbsbx.com",
    "pbs.twimg.com",
    "1min.ai/_next/image",
    "facebook.com",
    "fbcdn.net",
)

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}


def should_skip_fresh_run(now_bj: datetime) -> bool:
    """Only used by backup cron slots so duplicate runs on the same day don't burn quota."""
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
        if prev_dt.date() == now_bj.date() and len(existing.get("items") or []) >= 6:
            print(f"[Skip] Already updated today at {updated_str}; backup cron skipped.")
            return True
    except Exception:
        return False
    return False


def parse_bj_time(raw_str: str, now_bj: datetime) -> str:
    """Parse date/datetime string to Beijing time, strictly rejecting future or stale dates."""
    if not raw_str or not isinstance(raw_str, str):
        return ""
    s = raw_str.strip()
    dt = None
    has_time = False

    # Pure YYYY-MM-DD or YYYY/MM/DD
    m_date_only = re.fullmatch(r"(\d{4})[-/](\d{1,2})[-/](\d{1,2})", s)
    if m_date_only:
        try:
            dt = datetime(int(m_date_only.group(1)), int(m_date_only.group(2)), int(m_date_only.group(3)), tzinfo=BJ_TZ)
        except ValueError:
            return ""
    else:
        try:
            dt = parsedate_to_datetime(s)
            has_time = True
        except Exception:
            pass
        if dt is None:
            try:
                iso = s.replace("Z", "+00:00")
                dt = datetime.fromisoformat(iso)
                has_time = ("T" in s or " " in s)
            except Exception:
                pass

    if dt is None:
        # Try "Mon DD, YYYY" or "DD Mon YYYY"
        m_en1 = re.search(r"\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b", s)
        m_en2 = re.search(r"\b(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\b", s)
        if m_en1 and m_en1.group(1).lower() in MONTH_MAP:
            try:
                dt = datetime(int(m_en1.group(3)), MONTH_MAP[m_en1.group(1).lower()], int(m_en1.group(2)), tzinfo=BJ_TZ)
            except ValueError:
                return ""
        elif m_en2 and m_en2.group(2).lower() in MONTH_MAP:
            try:
                dt = datetime(int(m_en2.group(3)), MONTH_MAP[m_en2.group(2).lower()], int(m_en2.group(1)), tzinfo=BJ_TZ)
            except ValueError:
                return ""

    if dt is None:
        return ""
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc if has_time else BJ_TZ)

    dt_bj = dt.astimezone(BJ_TZ)
    # Reject future dates (>10 min ahead of current Beijing time)
    if dt_bj > now_bj + timedelta(minutes=10):
        return ""
    # Reject stale dates older than MAX_AGE_DAYS
    if dt_bj < now_bj - timedelta(days=MAX_AGE_DAYS):
        return ""
    return dt_bj.strftime("%Y-%m-%d %H:%M" if has_time else "%Y-%m-%d")


def post_json(url, payload, headers=None, timeout=50):
    data = json.dumps(payload).encode("utf-8")
    req_headers = {"Content-Type": "application/json", "User-Agent": "SiliconNote-Bot"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, data=data, headers=req_headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def get_json(url, headers=None, timeout=15):
    req_headers = {"User-Agent": "SiliconNote-Bot"}
    if headers:
        req_headers.update(headers)
    req = urllib.request.Request(url, headers=req_headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def is_valid_image_url(img_url: str) -> bool:
    if not img_url or not isinstance(img_url, str):
        return False
    low = img_url.strip().lower()
    if not (low.startswith("https://") or low.startswith("http://")):
        return False
    if any(b in low for b in BLOCKED_IMAGE_DOMAINS):
        return False
    if any(bad in low for bad in ("favicon", ".svg", "avatar", "logo-icon", "sprite")):
        return False
    return True


def extract_github_issue_or_release_time(url: str, now_bj: datetime) -> str:
    m_issue = re.match(r"https?://github\.com/([^/]+/[^/]+)/(?:issues|pull)/(\d+)", url)
    if m_issue:
        api = f"https://api.github.com/repos/{m_issue.group(1)}/issues/{m_issue.group(2)}"
        headers = {"Accept": "application/vnd.github+json"}
        if GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
        try:
            data = get_json(api, headers=headers, timeout=10)
            return parse_bj_time(data.get("created_at") or data.get("updated_at") or "", now_bj)
        except Exception:
            return ""
    m_rel = re.match(r"https?://github\.com/([^/]+/[^/]+)/releases/tag/([^/?#]+)", url)
    if m_rel:
        api = f"https://api.github.com/repos/{m_rel.group(1)}/releases/tags/{m_rel.group(2)}"
        headers = {"Accept": "application/vnd.github+json"}
        if GITHUB_TOKEN:
            headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"
        try:
            data = get_json(api, headers=headers, timeout=10)
            return parse_bj_time(data.get("published_at") or data.get("created_at") or "", now_bj)
        except Exception:
            return ""
    return ""


def fetch_page_date_and_image(url: str, now_bj: datetime):
    """Fetch exact publication date and article-own og:image from target HTML/API."""
    parsed_date = extract_github_issue_or_release_time(url, now_bj)
    page_image = ""

    # arXiv dateline check via abs page if html/pdf link
    target_url = url
    m_arxiv = re.match(r"https?://arxiv\.org/(?:html|pdf)/(\d{4}\.\d+)", url)
    if m_arxiv:
        target_url = f"https://arxiv.org/abs/{m_arxiv.group(1)}"

    # HuggingFace model page API check
    m_hf = re.match(r"https?://huggingface\.co/([^/?#]+/[^/?#]+)(?:$|/)", url)
    if m_hf and not url.startswith("https://huggingface.co/blog/") and not parsed_date:
        try:
            hf_info = get_json(f"https://huggingface.co/api/models/{m_hf.group(1)}", timeout=10)
            parsed_date = parse_bj_time(hf_info.get("createdAt") or hf_info.get("lastModified") or "", now_bj)
        except Exception:
            pass

    try:
        req = urllib.request.Request(
            target_url,
            headers={
                "User-Agent": "Mozilla/5.0 (compatible; SiliconNote-Bot/1.0)",
                "Accept": "text/html,application/xhtml+xml",
            },
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "html" in ctype or "xml" in ctype or not ctype:
                raw_bytes = resp.read(65536)
                head_html = raw_bytes.decode("utf-8", errors="ignore")

                # Extract og:image / twitter:image belonging to this article
                for img_pat in (
                    r'<meta[^>]+(?:property|name)=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
                    r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']og:image["\']',
                    r'<meta[^>]+(?:property|name)=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
                ):
                    m_img = re.search(img_pat, head_html, re.I)
                    if m_img:
                        cand_img = urllib.parse.urljoin(target_url, html_lib.unescape(m_img.group(1).strip()))
                        if is_valid_image_url(cand_img):
                            page_image = cand_img
                            break

                # Extract exact publication date from HTML metadata if not resolved yet
                if not parsed_date:
                    meta_patterns = (
                        r'<meta[^>]+(?:property|name)=["\'](?:article:published_time|og:published_time|citation_publication_date|citation_date|publishdate|pubdate|date|DC\.date\.issued)["\'][^>]+content=["\']([^"\']+)["\']',
                        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\'](?:article:published_time|og:published_time|citation_publication_date|citation_date|publishdate|pubdate|date|DC\.date\.issued)["\']',
                        r'"datePublished"\s*:\s*"([^"]+)"',
                        r'<time[^>]+datetime=["\']([^"\']+)["\']',
                        r'\[Submitted on\s+(\d{1,2}\s+[A-Za-z]+\s+\d{4})',
                    )
                    for pat in meta_patterns:
                        m_d = re.search(pat, head_html, re.I)
                        if m_d:
                            cand_d = parse_bj_time(html_lib.unescape(m_d.group(1)), now_bj)
                            if cand_d:
                                parsed_date = cand_d
                                break
    except Exception:
        pass

    # Fallback: URL path date like /2026/11/28/ or /2026-11-28
    if not parsed_date:
        m_url_d = re.search(r"/(20\d{2})[-/](\d{2})[-/](\d{2})(?:/|$|-)", url)
        if m_url_d:
            parsed_date = parse_bj_time(f"{m_url_d.group(1)}-{m_url_d.group(2)}-{m_url_d.group(3)}", now_bj)

    return parsed_date, page_image


def extract_date_from_snippet(text: str, now_bj: datetime) -> str:
    """Extract an explicit recent date from title/snippet text if page metadata was blocked."""
    if not text:
        return ""
    head = text[:360]
    for pat in (
        r"\b(20\d{2}[-/]\d{1,2}[-/]\d{1,2})\b",
        r"\b([A-Za-z]+\s+\d{1,2},\s+20\d{2})\b",
        r"\b(\d{1,2}\s+[A-Za-z]+\s+20\d{2})\b",
    ):
        for m in re.finditer(pat, head):
            cand = parse_bj_time(m.group(1), now_bj)
            if cand:
                return cand
    return ""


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
    """Use x-goog-api-key header with resilient fallback across available Flash models."""
    models = [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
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


def fetch_hf_config(hf_repo: str):
    url = f"https://huggingface.co/{hf_repo}/raw/main/config.json"
    req = urllib.request.Request(url, headers={"User-Agent": "SiliconNote-Bot"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def resolve_hf_repo(hf_repo: str) -> str:
    if not hf_repo:
        return ""
    if "/" in hf_repo:
        try:
            fetch_hf_config(hf_repo)
            return hf_repo
        except Exception:
            pass
    # Search HuggingFace API by repo leaf name to recover exact weight repo
    query_name = hf_repo.split("/")[-1].strip()
    if not query_name:
        return ""
    try:
        api_url = f"https://huggingface.co/api/models?search={urllib.parse.quote(query_name)}&sort=downloads&direction=-1&limit=3"
        candidates = get_json(api_url, timeout=10)
        for c in candidates:
            cid = c.get("id") or ""
            if cid:
                try:
                    fetch_hf_config(cid)
                    return cid
                except Exception:
                    continue
    except Exception:
        pass
    return ""


def enrich_open_model_spec(hf_repo: str):
    """Fetch HuggingFace config.json (including multimodal text_config) and compute physical metrics."""
    resolved_repo = resolve_hf_repo(hf_repo)
    if not resolved_repo:
        return {"config_verified": False}
    try:
        cfg = fetch_hf_config(resolved_repo)
        text_cfg = cfg.get("text_config") if isinstance(cfg.get("text_config"), dict) else cfg

        def pick(key, default=0):
            val = text_cfg.get(key)
            if val is None:
                val = cfg.get(key)
            return val if val is not None else default

        L = int(pick("num_hidden_layers") or pick("n_layer") or 0)
        H = int(pick("hidden_size") or pick("n_embd") or 0)
        Nq = int(pick("num_attention_heads") or pick("n_head") or 0)
        Nkv = int(pick("num_key_value_heads") or Nq or 0)
        if L <= 0 or H <= 0 or Nq <= 0:
            return {"hf_repo": resolved_repo, "config_verified": False}

        head_dim = int(pick("head_dim") or (H // max(Nq, 1)))
        experts = int(pick("num_local_experts") or pick("n_routed_experts") or 1)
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
            "head_dim",
            "kv_lora_rank",
        ]
        raw_subset = {}
        for k in keys:
            v = text_cfg.get(k) if k in text_cfg else cfg.get(k)
            if v is not None:
                raw_subset[k] = v

        return {
            "is_open_weight": True,
            "config_verified": True,
            "hf_repo": resolved_repo,
            "is_moe": experts > 1,
            "num_layers": L,
            "hidden_size": H,
            "gqa_ratio": round(Nq / max(Nkv, 1), 1),
            "kv_kb_per_token_bf16": round(kv_bytes_bf16 / 1024, 2),
            "max_context": int(pick("max_position_embeddings") or 0),
            "raw_config": raw_subset,
        }
    except Exception:
        return {"config_verified": False}


def fetch_tavily_news(now_bj: datetime):
    dated_items = []
    undated_items = []
    url_to_time = {}
    url_to_image = {}
    seen_urls = set()

    for cat, query, days_window, topic in SEARCH_QUERIES:
        payload = {
            "api_key": TAVILY_API_KEY,
            "query": query,
            "search_depth": "basic",
            "topic": topic,
            "days": days_window,
            "max_results": 6,
            "include_images": False,
        }
        try:
            res = post_json("https://api.tavily.com/search", payload, timeout=40)
            for r in res.get("results", []):
                u = (r.get("url") or "").strip()
                if not u or u in seen_urls:
                    continue
                if any(frag in u.lower() for frag in BLOCKED_URL_FRAGMENTS):
                    continue
                seen_urls.add(u)

                parsed_t = parse_bj_time(r.get("published_date", ""), now_bj)
                page_t, page_img = fetch_page_date_and_image(u, now_bj)
                snip_t = ""
                if not parsed_t and not page_t:
                    snip_t = extract_date_from_snippet(
                        f"{r.get('title', '')} {r.get('content', '')}", now_bj
                    )
                final_t = parsed_t or page_t or snip_t

                url_to_time[u] = final_t
                url_to_time[u.rstrip("/")] = final_t
                url_to_image[u] = page_img
                url_to_image[u.rstrip("/")] = page_img

                item = {
                    "suggested_category": cat,
                    "title": r.get("title", ""),
                    "url": u,
                    "published_at_parsed": final_t,
                    "content": (r.get("content") or "")[:650],
                    "image_url": page_img,
                }
                if final_t:
                    dated_items.append(item)
                else:
                    undated_items.append(item)
        except Exception as e:
            print(f"[Warn] Tavily failed for {cat}: {e}")

    print(f"[Info] Collected {len(dated_items)} dated items, skipped {len(undated_items)} undated items.")
    return dated_items, url_to_time, url_to_image


def summarize_with_gemini(raw_items, url_to_time, url_to_image, now_bj: datetime):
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
2. 彻底剔除娱乐八卦、搞笑玩梗、名人情绪口水战、年度盘点汇总文和低质震惊体！
3. verification 仅允许："official" | "freebie" | "preprint" | "unverified"。标题/摘要/标签中严禁任何 Emoji 表情。
4. 新模型自动解析字段：若为新模型发布，补充 `model_spec`（开源模型填 is_open_weight=true、hf_repo、params_summary、context_window；闭源模型填 is_open_weight=false、context_window、api_pricing、highlights）；其他新闻填 null。
5. source_url 必须原样保留输入素材中的原始 url，严禁改写或编造链接；published_at 必须原样保留输入素材中的 published_at_parsed。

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
    "source_url": "原始链接", "published_at": "YYYY-MM-DD 或 YYYY-MM-DD HH:MM", "tags": ["标签1", "标签2", "标签3"],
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

        src_url = (it.get("source_url") or "").strip()
        resolved_time = url_to_time.get(src_url, url_to_time.get(src_url.rstrip("/"), ""))
        if not resolved_time:
            # Strict requirement: drop items without an explicit verified date
            continue

        it["id"] = f"radar-{len(cleaned) + 1:03d}"
        it["published_at"] = resolved_time
        it["image_url"] = url_to_image.get(src_url, url_to_image.get(src_url.rstrip("/"), ""))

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


def _parse_archive_dt(raw: str, fallback_dt: datetime | None = None) -> datetime | None:
    if raw and isinstance(raw, str):
        s = raw.strip()
        for fmt in ("%Y-%m-%d %H:%M", "%Y-%m-%d"):
            m = re.match(r"(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2})?)", s)
            if m:
                token = m.group(1)
                try:
                    if len(token) == 10 and fmt == "%Y-%m-%d":
                        return datetime.strptime(token, fmt).replace(tzinfo=BJ_TZ)
                    if len(token) > 10 and fmt == "%Y-%m-%d %H:%M":
                        return datetime.strptime(token, fmt).replace(tzinfo=BJ_TZ)
                except ValueError:
                    pass
    return fallback_dt


def _make_stable_radar_id(item: dict, dt: datetime | None) -> str:
    date_part = dt.strftime("%Y%m%d") if dt else "undated"
    key = (item.get("source_url") or item.get("title_zh") or "").strip().lower().rstrip("/")
    digest = hashlib.sha1(key.encode("utf-8")).hexdigest()[:8]
    return f"radar-{date_part}-{digest}"


def merge_with_archive(new_digest: dict, now_bj: datetime) -> dict:
    """Merge newly fetched items with existing archive, deduplicate, keep last 90 days, sort newest-first."""
    cutoff = now_bj - timedelta(days=RETENTION_DAYS)
    collected_stamp = now_bj.strftime("%Y-%m-%d %H:%M")

    old_items = []
    old_fallback_dt = None
    if os.path.exists(OUTPUT_PATH):
        try:
            with open(OUTPUT_PATH, "r", encoding="utf-8") as f:
                existing = json.load(f)
            old_items = existing.get("items") or []
            old_fallback_dt = _parse_archive_dt(str(existing.get("updated_at") or ""), None)
        except Exception as e:
            print(f"[Warn] Failed to read existing archive {OUTPUT_PATH}: {e}")

    # Normalize & stamp new items (new items take priority on dedup)
    merged_by_key = {}
    url_to_key = {}
    title_to_key = {}

    def _upsert(item: dict, is_new: bool, fallback_dt: datetime | None):
        if not isinstance(item, dict):
            return
        url_norm = (item.get("source_url") or "").strip().lower().rstrip("/")
        title_norm = re.sub(r"\s+", " ", (item.get("title_zh") or "").strip().lower())
        if not url_norm and not title_norm:
            return

        existing_key = url_to_key.get(url_norm) if url_norm else None
        if not existing_key and title_norm:
            existing_key = title_to_key.get(title_norm)

        entry = dict(item)
        if is_new:
            entry["collected_at"] = entry.get("collected_at") or collected_stamp
        elif not entry.get("collected_at") and fallback_dt:
            entry["collected_at"] = fallback_dt.strftime("%Y-%m-%d %H:%M")

        eff_dt = _parse_archive_dt(entry.get("published_at") or "", None) or _parse_archive_dt(
            entry.get("collected_at") or "", fallback_dt
        )
        if eff_dt is None or eff_dt < cutoff:
            return

        if existing_key and not is_new:
            # Keep newer version, but preserve earlier collected_at if present
            prev_col = entry.get("collected_at")
            if prev_col and not merged_by_key[existing_key][0].get("collected_at"):
                merged_by_key[existing_key][0]["collected_at"] = prev_col
            return

        dedup_key = existing_key or (url_norm or title_norm)
        entry["id"] = _make_stable_radar_id(entry, eff_dt)
        merged_by_key[dedup_key] = (entry, eff_dt)
        if url_norm:
            url_to_key[url_norm] = dedup_key
        if title_norm:
            title_to_key[title_norm] = dedup_key

    for it in new_digest.get("items") or []:
        _upsert(it, is_new=True, fallback_dt=now_bj)
    for it in old_items:
        _upsert(it, is_new=False, fallback_dt=old_fallback_dt)

    # Sort strictly by effective timestamp descending (newest first)
    sorted_pairs = sorted(
        merged_by_key.values(),
        key=lambda pair: (pair[1].timestamp(), pair[0].get("collected_at") or "", pair[0].get("id") or ""),
        reverse=True,
    )
    final_items = [pair[0] for pair in sorted_pairs]

    return {
        "updated_at": new_digest.get("updated_at") or now_bj.strftime("%Y-%m-%d %H:%M (UTC+8)"),
        "retention_days": RETENTION_DAYS,
        "total_count": len(final_items),
        "items": final_items,
    }


if __name__ == "__main__":
    if not TAVILY_API_KEY or not GEMINI_API_KEY:
        print("[Error] Missing TAVILY_API_KEY or GEMINI_API_KEY.", file=sys.stderr)
        sys.exit(1)

    now_bj = datetime.now(BJ_TZ)
    if should_skip_fresh_run(now_bj):
        sys.exit(0)

    raw, url_to_time, url_to_image = fetch_tavily_news(now_bj)
    if not raw:
        print("[Error] No dated news items collected from Tavily.", file=sys.stderr)
        sys.exit(1)

    digest = summarize_with_gemini(raw, url_to_time, url_to_image, now_bj)
    if not digest.get("items"):
        print("[Error] Gemini produced 0 valid dated items.", file=sys.stderr)
        sys.exit(1)

    digest = merge_with_archive(digest, now_bj)

    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(digest, f, ensure_ascii=False, indent=2)
    print(f"[OK] Saved {digest['total_count']} items (rolling {RETENTION_DAYS}d archive) to {OUTPUT_PATH}")
