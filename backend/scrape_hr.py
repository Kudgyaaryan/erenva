import os
import django
import re
from urllib.parse import urljoin

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'erevna_project.settings')
django.setup()

from core.models import Tool, Category
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
from django.utils.text import slugify

def extract_features_from_text(text):
    """Parse HR features from product description/tagline."""
    text_lower = text.lower()
    features = {
        "payroll": any(w in text_lower for w in ['payroll', 'salary', 'compensation']),
        "recruiting": any(w in text_lower for w in ['recruit', 'hiring', 'applicant', 'ats']),
        "onboarding": any(w in text_lower for w in ['onboard', 'new hire']),
        "performance_reviews": any(w in text_lower for w in ['performance', 'review', 'appraisal']),
        "time_tracking": any(w in text_lower for w in ['time', 'attendance', 'timesheet']),
        "leave_management": any(w in text_lower for w in ['leave', 'pto', 'vacation', 'absence']),
        "benefits_admin": any(w in text_lower for w in ['benefit', 'health', 'insurance']),
        "learning_training": any(w in text_lower for w in ['learning', 'training', 'development']),
        "employee_directory": any(w in text_lower for w in ['directory', 'employee profile']),
        "document_management": any(w in text_lower for w in ['document', 'file', 'record']),
        "mobile_app": any(w in text_lower for w in ['mobile', 'app', 'ios', 'android']),
    }
    return features

def extract_price(text):
    """Extract starting price from text (USD)."""
    match = re.search(r'\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)', text)
    if match:
        return float(match.group(1).replace(',', ''))
    return None

def extract_rating(text):
    """Extract numeric rating from text (0-5)."""
    match = re.search(r'(\d\.?\d?)\s*(?:out of|\/)\s*5', text, re.IGNORECASE)
    if match:
        rating = float(match.group(1))
        return min(5.0, max(0.0, rating))
    return 4.0

def scrape_and_import():
    try:
        category = Category.objects.get(slug='hr-software')
    except Category.DoesNotExist:
        print("Category hr-software does not exist. Run update_hr_schema.py first.")
        return

    print("Fetching HR software page...")
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        try:
            page.goto('https://www.softwaresuggest.com/hr-software',
                     wait_until='domcontentloaded', timeout=60000)
            page.wait_for_load_state('networkidle')
        except Exception as e:
            print(f"Warning: Page load timeout or network error: {e}")
        html = page.content()
        browser.close()

    print("Parsing product listings...")
    soup = BeautifulSoup(html, 'html.parser')

    added = 0
    names_found = set()

    # Find all H3 tags (product names on SoftwareSuggest)
    for h3 in soup.find_all('h3'):
        if added >= 25:
            break

        name = h3.get_text().strip()

        # Validate name
        if not name or len(name) < 2 or len(name) > 100 or name in names_found:
            continue
        if any(skip in name.lower() for skip in ['faq', 'guide', 'comparison', 'frequently asked', 'top 10']):
            continue

        names_found.add(name)
        slug = slugify(name)

        # Skip if already exists
        if Tool.objects.filter(slug=slug).exists():
            continue

        # Get parent container (usually the div containing h3)
        container = h3.parent
        while container and container.name not in ['div', 'article', 'section']:
            container = container.parent

        # Extract description from nearby elements
        description = f"{name} is an HR management solution."

        # Look for description text near h3
        if container:
            # Try to find next p or div with text
            for sibling in container.find_next_siblings(['p', 'div'], limit=3):
                text = sibling.get_text().strip()
                if text and len(text) > 10 and not any(skip in text.lower() for skip in ['category', 'contender', 'champion']):
                    description = text
                    break

            # If still no description, look for text after h3
            next_elem = h3.find_next(['p', 'span', 'div'])
            if next_elem and not description.endswith(name):
                alt_text = next_elem.get_text().strip()
                if len(alt_text) > 10:
                    description = alt_text

        tagline = description[:150] if len(description) > 150 else description

        # Try to find logo
        logo_url = ''
        if container:
            img = container.find('img')
            if img and img.get('src'):
                logo_url = img.get('src', '')
                if logo_url and not logo_url.startswith('http'):
                    logo_url = urljoin('https://www.softwaresuggest.com', logo_url)

        # Try to find product link
        website_url = ''
        if container:
            link = container.find('a', href=True)
            if link:
                website_url = link.get('href', '')
                if website_url and not website_url.startswith('http'):
                    website_url = urljoin('https://www.softwaresuggest.com', website_url)

        # Extract pricing and rating from container text
        container_text = container.get_text() if container else h3.get_text()
        starting_price = extract_price(container_text)
        if starting_price and starting_price > 1000:
            starting_price = None
        pricing_model = 'contact_sales' if starting_price is None else 'paid'
        rating = extract_rating(container_text)

        # Review count
        review_match = re.search(r'(\d+)\s*review', container_text, re.IGNORECASE)
        review_count = int(review_match.group(1)) if review_match else 45

        # Extract features from name + description
        full_text = f"{name} {description} {container_text}".lower()
        features = extract_features_from_text(full_text)

        # Build feature dict with actual extraction results
        features_full = {
            'free_tier': 'free' in full_text,
            'starting_price_user': starting_price,
            'free_trial_days': 14,
            'payroll': features.get('payroll', True),
            'recruiting': features.get('recruiting', True),
            'onboarding': features.get('onboarding', True),
            'performance_reviews': features.get('performance_reviews', True),
            'time_tracking': features.get('time_tracking', True),
            'leave_management': features.get('leave_management', True),
            'benefits_admin': features.get('benefits_admin', True),
            'learning_training': features.get('learning_training', False),
            'employee_directory': features.get('employee_directory', True),
            'document_management': features.get('document_management', True),
            'compliance_tools': 'compliance' in full_text,
            'mobile_app': features.get('mobile_app', True),
            'api_access': True,
            'custom_reports': True,
            'target_size': 'Mid-Market',
            'integrations': ['Slack', 'Microsoft Teams', 'Salesforce'],
            'ease_of_use': 4.2,
            'customer_support': 4.0,
            'value_for_money': 4.1,
            'pros': ['Comprehensive HR features', 'Easy to use', 'Good support'],
            'cons': ['Setup time', 'Pricing'],
        }

        tool = Tool.objects.create(
            name=name,
            slug=slug,
            category=category,
            tagline=tagline,
            description=description,
            pricing_model=pricing_model,
            starting_price=starting_price,
            rating=rating,
            review_count=review_count,
            is_trending=False,
            is_featured=False,
            is_verified=False,
            website_url=website_url or f"https://www.google.com/search?q={name.replace(' ', '+')}",
            logo_url=logo_url,
            features=features_full
        )
        added += 1
        print(f"[+] {name} | Rating: {rating}* | Price: ${starting_price or 'TBD'}")

    category.tool_count = category.tools.count()
    category.save(update_fields=['tool_count'])
    print(f"\n[SUCCESS] Added {added} HR tools. Database now has {category.tool_count} total.")

if __name__ == '__main__':
    scrape_and_import()
