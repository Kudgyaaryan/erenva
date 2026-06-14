import json
import re
from django.conf import settings

# Simple in-memory cache: query string → parsed intent dict
# Prevents hammering the API with the same search on every keystroke
_QUERY_CACHE: dict = {}
_CACHE_MAX = 200  # evict oldest when full


def _get_gemini_client():
    """Return a configured Gemini client using the project API key."""
    from google import genai
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def parse_search_query(query: str) -> dict:
    """
    Passes the natural language query to Gemini 2.5 Flash-Lite
    to extract structured JSON filters. Falls back to regex if API fails.
    """
    system_prompt = """You extract search filters for B2B software from a user query.
Output ONLY valid JSON. No markdown, no explanations.
Categories allowed: crm, hr, project-management, marketing, design, analytics, unknown.

CRITICAL RULES:
1. ONLY include fields explicitly mentioned. Do NOT hallucinate budgets or features.
2. ANY specific capabilities, modules, or tools requested by the user (e.g., "sales forecasting", "api", "mobile app") MUST go into `features_required` as snake_case strings. Fix minor typos automatically.
3. If the user explicitly says they do NOT want a feature (e.g. "without", "doesn't have"), put it in `features_excluded` (snake_case).
4. Separate features from pricing. "lead scoring under 1000" means feature is "lead_scoring" and budget is 1000.
5. ABSOLUTELY NO MATH. Extract raw number and identify period/multiplier separately.
6. Company size: 1-50 = "startup", 51-500 = "mid_market", 501+ = "enterprise"

Output a JSON object with ONLY the fields that are explicitly mentioned. Use this schema:
{
  "search_intent": "1-2 sentence summary of what user wants",
  "category": "one of the allowed categories or null",
  "company_context": {
    "industry": "string or null",
    "target_size": "startup | mid_market | enterprise or null"
  },
  "budget": {
    "currency_extracted": "INR | USD | etc",
    "raw_budget_number": 10,
    "budget_period": "monthly | annual | none",
    "currency_multiplier": "lakh | crore | thousand | none"
  },
  "features_required": ["snake_case_feature_a", "snake_case_feature_b"],
  "features_excluded": ["snake_case_feature_c"],
  "vendors_to_evaluate": ["competitor_name"],
  "compliance_and_security": ["soc_2", "hipaa"]
}"""

    # ── Cache hit ─────────────────────────────────────────────────────────
    cache_key = query.strip().lower()
    if cache_key in _QUERY_CACHE:
        print(f"[ai_search] cache hit: '{query}'")
        return _QUERY_CACHE[cache_key]

    import time
    client = _get_gemini_client()
    response = None
    
    for attempt in range(4):
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"{system_prompt}\n\nUser query: {query}",
                config={
                    "response_mime_type": "application/json",
                    "temperature": 0,
                },
            )
            break
        except Exception as e:
            err_str = str(e)
            if ('429' in err_str or '503' in err_str) and attempt < 3:
                # Wait 1s, 3s, 5s for retries
                time.sleep((2 ** attempt) + 1)
                continue
            # If it's not a rate limit error or we exhausted retries, log and fallback
            print(f"[ai_search] API Error: {err_str}")
            break

    try:
        if response is None:
            raise RuntimeError("API request failed after retries")
        content = response.text.strip()
        parsed = json.loads(content)

        # Budget regex fallback if AI missed a numeric budget
        lower_q = query.lower()
        budget_obj = parsed.get("budget") or {}
        if not budget_obj.get("raw_budget_number"):
            budget_match = re.search(
                r'(?:under|below|max|maximum|budget|price|within|under\s*₹)\s*(\d+)',
                lower_q
            )
            if budget_match:
                if "budget" not in parsed or not isinstance(parsed["budget"], dict):
                    parsed["budget"] = {}
                parsed["budget"]["raw_budget_number"] = float(budget_match.group(1))
                parsed["budget"]["currency_extracted"] = "INR"
                parsed["budget"]["budget_period"] = "none"
                parsed["budget"]["currency_multiplier"] = "none"

        # Prune empty/null fields so frontend doesn't render them
        def prune_empty(d):
            if not isinstance(d, dict):
                return d
            pruned = {}
            for k, v in d.items():
                if isinstance(v, dict):
                    v = prune_empty(v)
                if v not in (None, "", [], {}):
                    pruned[k] = v
            return pruned

        result = prune_empty(parsed)

        # ── Store in cache ────────────────────────────────────────────────
        if len(_QUERY_CACHE) >= _CACHE_MAX:
            # Evict the oldest entry
            oldest = next(iter(_QUERY_CACHE))
            del _QUERY_CACHE[oldest]
        _QUERY_CACHE[cache_key] = result
        print(f"[ai_search] cached '{query}' ({len(_QUERY_CACHE)}/{_CACHE_MAX})")

        return result

    except Exception as e:
        print(f"Gemini parse error: {e}")

        # Smart Regex Fallback if Gemini fails or times out
        intent = {}
        lower_q = query.lower()

        if "crm" in lower_q or "erm" in lower_q:
            intent["category"] = "crm"
        elif "hr" in lower_q or "human resource" in lower_q:
            intent["category"] = "hr"
        elif "project" in lower_q:
            intent["category"] = "project-management"

        budget_match = re.search(
            r'(?:under|below|max|maximum|budget|price|within|under\s*₹)\s*(\d+)',
            lower_q
        )
        if budget_match:
            intent["budget"] = {
                "currency_extracted": "INR",
                "raw_budget_number": float(budget_match.group(1)),
                "budget_period": "none",
                "currency_multiplier": "none",
            }

        if "category" not in intent:
            intent["query"] = query

        return intent
