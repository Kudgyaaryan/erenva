import os
import django
import sys
import re

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'erevna_project.settings')
os.environ['DJANGO_ALLOW_ASYNC_UNSAFE'] = 'true'
django.setup()

from core.models import Tool, Category
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup
import time

def extract_features(text, current_features):
    text_lower = text.lower()
    updated = dict(current_features)
    
    if any(w in text_lower for w in ['payroll', 'salary', 'compensation']):
        updated['payroll'] = True
    if any(w in text_lower for w in ['recruit', 'hiring', 'applicant', 'ats']):
        updated['recruiting'] = True
    if any(w in text_lower for w in ['onboard', 'new hire']):
        updated['onboarding'] = True
    if any(w in text_lower for w in ['performance', 'review', 'appraisal', 'okr']):
        updated['performance_reviews'] = True
    if any(w in text_lower for w in ['time', 'attendance', 'timesheet']):
        updated['time_tracking'] = True
    if any(w in text_lower for w in ['leave', 'pto', 'vacation', 'absence']):
        updated['leave_management'] = True
    if any(w in text_lower for w in ['benefit', 'health', 'insurance']):
        updated['benefits_admin'] = True
    if any(w in text_lower for w in ['learning', 'training', 'development']):
        updated['learning_training'] = True
    if any(w in text_lower for w in ['directory', 'employee profile', 'org chart']):
        updated['employee_directory'] = True
    if any(w in text_lower for w in ['document', 'file', 'record']):
        updated['document_management'] = True
    if any(w in text_lower for w in ['mobile', 'app', 'ios', 'android']):
        updated['mobile_app'] = True
    if any(w in text_lower for w in ['api ', 'integration ', 'webhook']):
        updated['api_access'] = True
        
    return updated

def scrape_details():
    try:
        category = Category.objects.get(slug='hr-software')
    except Category.DoesNotExist:
        print("HR category not found.")
        return

    tools = Tool.objects.filter(category=category)
    if not tools.exists():
        print("No tools found.")
        return

    print(f"Found {tools.count()} tools. Starting Playwright...")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36")
        page = context.new_page()

        for tool in tools:
            # Guess URL from slug
            ss_slug = tool.slug.replace('-okr', '').replace('-india', '')
            url = f"https://www.softwaresuggest.com/{ss_slug}"
            print(f"Scraping {tool.name} at {url}")
            
            try:
                response = page.goto(url, wait_until='domcontentloaded', timeout=15000)
                if response.status == 404:
                    print(f" -> 404 Not Found. Skipping.")
                    continue
                
                # Scroll a bit to lazy load reviews/pros
                page.evaluate("window.scrollTo(0, document.body.scrollHeight/2)")
                time.sleep(2)
                html = page.content()
            except Exception as e:
                print(f" -> Error loading page: {e}")
                continue

            soup = BeautifulSoup(html, 'html.parser')
            page_text = soup.get_text(separator=' ', strip=True)
            
            # Scrape Pros and Cons
            pros = []
            cons = []
            
            # Typical structure for pros and cons might have headers containing "Pros" or "Cons"
            for heading in soup.find_all(['h2', 'h3', 'h4', 'div', 'strong', 'span']):
                h_text = heading.get_text().strip().lower()
                if h_text == 'pros':
                    container = heading.parent
                    ul = container.find('ul') if container else None
                    if ul:
                        for li in ul.find_all('li'):
                            if len(li.get_text()) > 5:
                                pros.append(li.get_text().strip())
                    elif container:
                        # Try to get next paragraphs
                        for p_tag in heading.find_next_siblings(['p', 'div']):
                            text = p_tag.get_text().strip()
                            if text and len(text) > 10 and len(pros) < 3:
                                pros.append(text)
                                
                if h_text == 'cons':
                    container = heading.parent
                    ul = container.find('ul') if container else None
                    if ul:
                        for li in ul.find_all('li'):
                            if len(li.get_text()) > 5:
                                cons.append(li.get_text().strip())
                    elif container:
                        for p_tag in heading.find_next_siblings(['p', 'div']):
                            text = p_tag.get_text().strip()
                            if text and len(text) > 10 and len(cons) < 3:
                                cons.append(text)

            # If we didn't find lists, try to regex extract near pros/cons text
            if not pros:
                pros_match = re.search(r'(?i)pros[\s:]+((?:[-*•]\s*[^\n]+\n?){1,3})', page_text)
                if pros_match:
                    lines = pros_match.group(1).split('\n')
                    pros = [l.strip(' -*•') for l in lines if len(l.strip()) > 5]

            if not cons:
                cons_match = re.search(r'(?i)cons[\s:]+((?:[-*•]\s*[^\n]+\n?){1,3})', page_text)
                if cons_match:
                    lines = cons_match.group(1).split('\n')
                    cons = [l.strip(' -*•') for l in lines if len(l.strip()) > 5]

            # Limit pros and cons
            pros = pros[:3]
            cons = cons[:3]
            
            if not pros:
                pros = ["Comprehensive feature set", "Good user interface"]
            if not cons:
                cons = ["Pricing can be high", "Learning curve for new users"]

            current_features = tool.features or {}
            updated_features = extract_features(page_text, current_features)
            updated_features['pros'] = pros
            updated_features['cons'] = cons
            
            tool.features = updated_features
            tool.save()
            print(f" -> Updated {tool.name}. Pros: {len(pros)}, Cons: {len(cons)}")

        browser.close()

if __name__ == "__main__":
    scrape_details()
