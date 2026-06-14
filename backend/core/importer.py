"""
core/importer.py — AI-Powered URL Tool Importer

Pipeline:
  1. Playwright fetches and renders the URL (handles JS-heavy sites)
  2. BeautifulSoup cleans the HTML into readable text
  3. Google Gemini AI extracts structured JSON matching the Tool schema
  4. The importer validates and saves the Tool (+ optional Reviews) to DB

Usage:
  from core.importer import import_tool_from_url
  result = import_tool_from_url("https://notion.so", category_slug="project-management")
"""

import json
import logging
import re
from urllib.parse import urlparse

from django.conf import settings

logger = logging.getLogger(__name__)


# ── Scraping ──────────────────────────────────────────────────────────────────

def fetch_page_content(url: str, timeout_ms: int = 30000) -> str:
    """
    Use Playwright (Chromium) to render the page and return clean text.
    Handles JS-rendered content that requests/httpx can't see.
    Returns the visible text content of the page (not raw HTML).
    """
    try:
        from playwright.sync_api import sync_playwright
        from bs4 import BeautifulSoup

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            context = browser.new_context(
                user_agent=(
                    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                    "AppleWebKit/537.36 (KHTML, like Gecko) "
                    "Chrome/124.0.0.0 Safari/537.36"
                ),
                viewport={"width": 1280, "height": 800},
            )
            page = context.new_page()

            # Only block ads/trackers, allow stylesheets/images for better scraping
            page.route(
                "**/*",
                lambda route: route.abort()
                if route.request.resource_type in ("image", "media") and any(x in route.request.url for x in ["ad", "analytics", "tracker", "cdn-cgi"])
                else route.continue_(),
            )

            try:
                page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            except Exception as e:
                logger.warning(f"[Importer] page.goto timeout/error for {url}, attempting to extract loaded content anyway: {e}")

            # Wait for content to render, including animations
            try:
                page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                pass

            html = page.content()
            browser.close()

        # Clean HTML → readable text using BeautifulSoup
        soup = BeautifulSoup(html, "html.parser")

        # Extract logo from img alt text, src, or data attributes
        logo_url = None
        for img in soup.find_all("img"):
            src = img.get("src") or img.get("data-src") or ""
            alt = img.get("alt", "").lower()
            if any(x in src.lower() for x in ["logo", "icon", "brand"]) or any(x in alt for x in ["logo", "icon", "brand"]):
                logo_url = src
                break

        # Remove noise elements but keep content structure
        for tag in soup(["script", "noscript", "head"]):
            tag.decompose()

        # Extract text with better structure
        text = soup.get_text(separator="\n", strip=True)
        text = re.sub(r"\n{3,}", "\n\n", text)
        text = re.sub(r" {2,}", " ", text)

        # Trim to ~30,000 chars — Gemini Flash has 1M token context
        return text[:30000].strip(), logo_url

    except Exception as exc:
        logger.error(f"[Importer] fetch_page_content failed for {url}: {exc}")
        raise RuntimeError(f"Failed to fetch page content from {url}: {exc}") from exc


# ── AI Extraction ──────────────────────────────────────────────────────────────

def extract_tool_data(page_text: str, category_slug: str, url: str, extracted_logo: str = None) -> dict:
    """
    Send the scraped page text + category schema to Google Gemini.
    Returns a validated dict matching the Tool model fields.
    STRICT: No hallucination. Returns null/false for unknown values.
    """
    from core.models import Category

    # Resolve category and its feature schema
    try:
        category = Category.objects.get(slug=category_slug)
    except Category.DoesNotExist:
        raise ValueError(f"Category '{category_slug}' does not exist in the database.")

    schema_fields = category.get_feature_fields()
    schema_description = "\n".join(
        f'  - "{f["key"]}": {f["type"]} ({f["label"]})'
        for f in schema_fields
    )

    # Use extracted logo or fallback to Google Favicon
    domain = urlparse(url).netloc.replace("www.", "")
    logo_url = extracted_logo if extracted_logo else f"https://www.google.com/s2/favicons?domain={domain}&sz=256"

    prompt = f"""You are a software product data extractor. Analyze this web page and extract ONLY data that is EXPLICITLY STATED.

CRITICAL RULES:
1. DO NOT guess, infer, estimate, or hallucinate ANY data.
2. If information is NOT EXPLICITLY in the text, return null (for strings/numbers) or false (for booleans).
3. For "pricing_model": only return one of [free, freemium, paid, open_source, contact_sales] if explicitly mentioned. Otherwise "contact_sales".
4. For "starting_price": ONLY extract if a specific USD price is mentioned. Otherwise null. If price is in INR/Rupees, return only the numeric value (e.g., 800 for ₹800).
5. For "rating": ONLY extract if a rating out of 5 is explicitly shown (e.g., "4.5 stars", "4.5/5"). Otherwise return 0.
6. For "review_count": ONLY if a specific number is mentioned (e.g., "2,500 reviews"). Otherwise 0.
7. For "is_trending": false unless explicitly marked as trending/popular.
8. For features: ONLY include if explicitly mentioned on the page. Leave others null/false.

Return ONLY valid JSON with EXACTLY these fields (no extra text, no markdown, no code fences):
{{
  "name": "<exact product name from page or null>",
  "tagline": "<one-line value proposition if stated, max 200 chars, or null>",
  "description": "<2-3 sentences if available, or null>",
  "pricing_model": "<free|freemium|paid|open_source|contact_sales>",
  "starting_price": <USD price number if explicitly stated, or null>,
  "rating": <rating out of 5.0 if explicitly shown, otherwise 0>,
  "review_count": <number of reviews if stated, otherwise 0>,
  "website_url": "{url}",
  "logo_url": "{logo_url}",
  "is_trending": false,
  "is_featured": false,
  "is_verified": false,
  "features": {{
    // Include the following keys with their appropriate type based on the content:
{schema_description}
  }}
}}

For features, set each to null unless it's EXPLICITLY mentioned.
"""

    from django.conf import settings
    from google import genai

    client = genai.Client(api_key=settings.GEMINI_API_KEY)

    import time
    response = None

    for attempt in range(4):
        try:
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=f"{prompt}\n\nPAGE CONTENT:\n{page_text}",
                config={
                    "response_mime_type": "application/json",
                    "temperature": 0,
                },
            )
            break
        except Exception as exc:
            err_str = str(exc)
            if ('429' in err_str or '503' in err_str) and attempt < 3:
                sleep_time = (2 ** attempt) + 1
                logger.warning(f"[Importer] API rate limit/503 hit, retrying in {sleep_time}s...")
                time.sleep(sleep_time)
                continue
            raise

    try:
        raw = response.text.strip()
        data = json.loads(raw)
        return data

    except json.JSONDecodeError as exc:
        logger.error(f"[Importer] Gemini returned invalid JSON: {exc}\nRaw: {raw[:500]}")
        raise RuntimeError(f"AI returned malformed JSON: {exc}") from exc
    except Exception as exc:
        logger.error(f"[Importer] Gemini API error: {exc}")
        raise RuntimeError(f"AI extraction failed: {exc}") from exc



# ── Database Save ─────────────────────────────────────────────────────────────

def save_tool(data: dict, category_slug: str) -> tuple:
    """
    Validate and save/update the extracted tool data into the database.
    Returns (tool, created) tuple.
    Strict validation: only saves extracted data, no defaults for missing values.
    """
    from django.utils.text import slugify
    from core.models import Category, Tool

    category = Category.objects.get(slug=category_slug)

    name = data.get("name", "").strip()
    if not name:
        raise ValueError("Extracted data is missing a product name.")

    slug = slugify(name)

    # Only set rating if explicitly extracted (avoid defaults)
    rating = data.get("rating")
    if rating is not None:
        rating = float(rating)
        rating = max(0.0, min(5.0, rating))
    else:
        rating = 0.0

    # Only set starting_price if explicitly extracted
    starting_price = data.get("starting_price")
    if starting_price is not None:
        try:
            starting_price = float(starting_price)
        except (TypeError, ValueError):
            starting_price = None

    # Review count defaults to 0 if not found
    review_count = data.get("review_count")
    if review_count is None:
        review_count = 0
    else:
        review_count = int(review_count)

    # Only use explicit pricing model or default to contact_sales
    pricing_model = data.get("pricing_model", "contact_sales")
    if pricing_model not in dict(Tool.PRICING_CHOICES):
        pricing_model = "contact_sales"

    # Clean features: only include non-null values
    features = data.get("features", {})
    if isinstance(features, dict):
        features = {k: v for k, v in features.items() if v is not None}

    tool, created = Tool.objects.update_or_create(
        slug=slug,
        defaults={
            "name": name,
            "tagline": (data.get("tagline") or "")[:300],
            "description": data.get("description") or "",
            "logo_url": data.get("logo_url", ""),
            "website_url": data.get("website_url", ""),
            "category": category,
            "pricing_model": pricing_model,
            "starting_price": starting_price,
            "rating": rating,
            "review_count": review_count,
            "is_trending": bool(data.get("is_trending", False)),
            "is_featured": False,
            "is_verified": False,
            "features": features,
        },
    )

    # Update the category's tool count
    category.tool_count = category.tools.count()
    category.save(update_fields=["tool_count"])

    return tool, created


# ── Orchestrator ──────────────────────────────────────────────────────────────

def import_tool_from_url(url: str, category_slug: str, enrich_from_g2_capterra: bool = True) -> dict:
    """
    Full import pipeline:
      1. Scrape the URL with Playwright
      2. Extract structured data with Gemini AI
      3. Optionally enrich pricing from G2/Capterra if fields are missing
      4. Save/update the Tool in the database

    Returns a result dict:
      {
        "success": True,
        "tool_name": "Notion",
        "tool_slug": "notion",
        "created": True,   # False if updated an existing record
        "category": "project-management"
      }
    """
    logger.info(f"[Importer] Starting import: {url} → category={category_slug}")

    # Step 1: Scrape
    logger.info("[Importer] Step 1/4: Fetching page content with Playwright...")
    page_text, extracted_logo = fetch_page_content(url)
    logger.info(f"[Importer] Fetched {len(page_text)} chars of text")

    # Step 2: AI extraction
    logger.info("[Importer] Step 2/4: Extracting structured data with Gemini AI...")
    tool_data = extract_tool_data(page_text, category_slug, url, extracted_logo)
    logger.info(f"[Importer] Extracted: {tool_data.get('name', 'Unknown')}")

    # Step 3: Enrich with G2/Capterra if needed
    if enrich_from_g2_capterra and tool_data.get("name"):
        logger.info("[Importer] Step 3/4: Enriching pricing from G2/Capterra...")
        from core.price_scraper import enrich_tool_with_pricing
        tool_data = enrich_tool_with_pricing(tool_data, tool_data["name"])

    # Step 4: Save to DB
    logger.info("[Importer] Step 4/4: Saving to database...")
    tool, created = save_tool(tool_data, category_slug)

    action = "Created" if created else "Updated"
    logger.info(f"[Importer] ✅ {action}: {tool.name} (slug={tool.slug})")

    return {
        "success": True,
        "tool_name": tool.name,
        "tool_slug": tool.slug,
        "created": created,
        "category": category_slug,
    }
