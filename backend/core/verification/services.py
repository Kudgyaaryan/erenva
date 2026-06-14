import hashlib
import json
import logging
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import ollama

from core.models import SoftwareSnapshot

logger = logging.getLogger(__name__)


def scrape_software_page(url):
    """
    Scrapes a webpage using Playwright and returns cleaned text.
    Uses headless Chromium.
    """
    text_content = ""
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            # Wait until network is mostly idle to capture JS-rendered content
            page.goto(url, wait_until='networkidle', timeout=30000)
            
            # Extract HTML
            html_content = page.content()
            
            # Use BeautifulSoup to clean up HTML and get just the text
            soup = BeautifulSoup(html_content, 'html.parser')
            
            # Remove script and style elements
            for script in soup(["script", "style"]):
                script.extract()
                
            # Get text and clean it up
            text = soup.get_text(separator=' ')
            
            # Collapse whitespace
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text_content = '\n'.join(chunk for chunk in chunks if chunk)
            
            browser.close()
    except Exception as e:
        logger.error(f"Error scraping {url}: {e}")
        
    return text_content


def generate_content_hash(text):
    """
    Generates an MD5 hash of the given text content.
    """
    if not text:
        return ""
    return hashlib.md5(text.encode('utf-8')).hexdigest()


def compare_hashes(old_hash, new_hash):
    """
    Returns True if the hashes are different, indicating content has changed.
    """
    if not old_hash or not new_hash:
        return True # Can't confidently say unchanged if one is missing
    return old_hash != new_hash


def save_snapshot(tool, page_content, content_hash, extracted_data=None):
    """
    Creates and saves a SoftwareSnapshot for the given tool.
    """
    if extracted_data is None:
        extracted_data = {}
        
    snapshot = SoftwareSnapshot.objects.create(
        tool=tool,
        page_content=page_content,
        content_hash=content_hash,
        extracted_data=extracted_data
    )
    return snapshot


def analyze_changes_with_ollama(old_content, new_content):
    """
    Uses Ollama to compare old and new content to identify meaningful changes.
    Expected to return a dict with keys:
    meaningful_change, price_changes, added_features, removed_features, summary
    """
    system_prompt = """You are an AI tasked with analyzing changes to a B2B software webpage.
Compare the OLD CONTENT and NEW CONTENT. Return ONLY a valid JSON object. No markdown, no explanations.

Expected JSON schema:
{
  "meaningful_change": boolean, // true if there are feature changes, price changes, or significant positioning changes
  "price_changes": list of strings, // EXPLICITLY state what the price was before, and what it is now (e.g., "Price changed from $100 to $1000")
  "added_features": list of strings, // newly added features (use concise 2-4 word names)
  "removed_features": list of strings, // features that were removed (use concise 2-4 word names)
  "summary": string // a brief summary of what changed
}

CRITICAL RULES:
1. Pay close attention to NEGATION. If the text says "does not have X", "lacks Y", or "we removed Z", you MUST put it in "removed_features", NEVER in "added_features".
2. Ignore trivial changes like minor wording, copyright year updates, etc.
3. If pricing changed, you MUST include the actual numbers in the price_changes array, not just the word "Pricing".
"""

    user_prompt = f"OLD CONTENT:\n{old_content[:15000]}\n\nNEW CONTENT:\n{new_content[:15000]}"

    default_response = {
        "meaningful_change": False,
        "price_changes": [],
        "added_features": [],
        "removed_features": [],
        "summary": "Failed to analyze changes."
    }

    from django.conf import settings
    from google import genai

    try:
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"{system_prompt}\n\n{user_prompt}",
            config={
                "response_mime_type": "application/json",
                "temperature": 0,
            },
        )
        
        content = response.text.strip()
        parsed = json.loads(content)
        
        # Ensure all required keys exist
        for key in default_response.keys():
            if key not in parsed:
                parsed[key] = default_response[key]
                
        return parsed
        
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI JSON response: {e}")
        return default_response
    except Exception as e:
        logger.error(f"Error during AI analysis: {e}")
        return default_response
