"""
core/price_scraper.py — Scrape pricing from G2 and Capterra

Usage:
  from core.price_scraper import get_g2_tool_price, get_capterra_tool_price
  price = get_g2_tool_price("slack")
  price = get_capterra_tool_price("hubspot-crm")
"""

import logging
import re
from urllib.parse import quote

logger = logging.getLogger(__name__)


def get_g2_tool_price(tool_slug: str) -> dict:
    """
    Scrape G2 product page for pricing info.
    Returns: {"starting_price": float or None, "rating": float, "review_count": int}
    """
    try:
        from playwright.sync_api import sync_playwright
        from bs4 import BeautifulSoup

        url = f"https://www.g2.com/products/{tool_slug}/reviews"

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            )

            page.goto(url, wait_until="domcontentloaded", timeout=15000)
            page.wait_for_load_state("networkidle", timeout=5000)

            html = page.content()
            browser.close()

        soup = BeautifulSoup(html, "html.parser")

        result = {"starting_price": None, "rating": 0.0, "review_count": 0}

        # Extract rating
        rating_elem = soup.find("span", {"data-test": "rating-score"})
        if rating_elem:
            try:
                result["rating"] = float(rating_elem.get_text(strip=True))
            except ValueError:
                pass

        # Extract review count
        review_elem = soup.find("span", {"data-test": "review-count"})
        if review_elem:
            text = review_elem.get_text(strip=True)
            match = re.search(r"(\d+(?:,\d+)?)", text.replace(",", ""))
            if match:
                try:
                    result["review_count"] = int(match.group(1))
                except ValueError:
                    pass

        # Extract pricing
        price_elem = soup.find("span", {"data-test": "price"})
        if price_elem:
            text = price_elem.get_text(strip=True)
            match = re.search(r"\$(\d+(?:\.\d{2})?)", text)
            if match:
                try:
                    result["starting_price"] = float(match.group(1))
                except ValueError:
                    pass

        return result

    except Exception as exc:
        logger.warning(f"[G2 Scraper] Failed to scrape {tool_slug}: {exc}")
        return {"starting_price": None, "rating": 0.0, "review_count": 0}


def get_capterra_tool_price(tool_slug: str) -> dict:
    """
    Scrape Capterra product page for pricing info.
    Returns: {"starting_price": float or None, "rating": float, "review_count": int}
    """
    try:
        from playwright.sync_api import sync_playwright
        from bs4 import BeautifulSoup

        url = f"https://www.capterra.com/p/{tool_slug}/"

        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
            )

            page.goto(url, wait_until="domcontentloaded", timeout=15000)
            page.wait_for_load_state("networkidle", timeout=5000)

            html = page.content()
            browser.close()

        soup = BeautifulSoup(html, "html.parser")

        result = {"starting_price": None, "rating": 0.0, "review_count": 0}

        # Extract rating (Capterra shows it in the header)
        rating_elem = soup.find("span", {"class": re.compile(r".*rating.*")})
        if rating_elem:
            text = rating_elem.get_text(strip=True)
            match = re.search(r"(\d+\.\d+)", text)
            if match:
                try:
                    result["rating"] = float(match.group(1))
                except ValueError:
                    pass

        # Extract review count
        review_text = soup.find("p", string=re.compile(r"reviews"))
        if review_text:
            match = re.search(r"(\d+(?:,\d+)?)\s+reviews", review_text.get_text())
            if match:
                try:
                    result["review_count"] = int(match.group(1).replace(",", ""))
                except ValueError:
                    pass

        # Extract pricing
        price_text = soup.find("p", string=re.compile(r"\$"))
        if price_text:
            match = re.search(r"\$(\d+(?:\.\d{2})?)", price_text.get_text())
            if match:
                try:
                    result["starting_price"] = float(match.group(1))
                except ValueError:
                    pass

        return result

    except Exception as exc:
        logger.warning(f"[Capterra Scraper] Failed to scrape {tool_slug}: {exc}")
        return {"starting_price": None, "rating": 0.0, "review_count": 0}


def enrich_tool_with_pricing(tool_data: dict, tool_name: str) -> dict:
    """
    Enrich extracted tool data with pricing from G2/Capterra if fields are missing.
    Tries G2 first, then Capterra as fallback.
    """
    # Only fetch if pricing is not already extracted
    if tool_data.get("starting_price") is None or tool_data.get("rating") == 0:
        tool_slug = tool_name.lower().replace(" ", "-").replace(".", "")

        # Try G2
        g2_data = get_g2_tool_price(tool_slug)
        if g2_data["starting_price"] or g2_data["rating"] > 0:
            if tool_data.get("starting_price") is None:
                tool_data["starting_price"] = g2_data["starting_price"]
            if tool_data.get("rating", 0) == 0:
                tool_data["rating"] = g2_data["rating"]
            if tool_data.get("review_count", 0) == 0:
                tool_data["review_count"] = g2_data["review_count"]
            return tool_data

        # Fallback to Capterra
        capterra_data = get_capterra_tool_price(tool_slug)
        if capterra_data["starting_price"] or capterra_data["rating"] > 0:
            if tool_data.get("starting_price") is None:
                tool_data["starting_price"] = capterra_data["starting_price"]
            if tool_data.get("rating", 0) == 0:
                tool_data["rating"] = capterra_data["rating"]
            if tool_data.get("review_count", 0) == 0:
                tool_data["review_count"] = capterra_data["review_count"]

    return tool_data
