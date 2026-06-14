import argparse
import asyncio
from django.core.management.base import BaseCommand
from core.importer import import_tool_from_url
from core.models import Category

class Command(BaseCommand):
    help = "Batch imports tools by scraping a category listing page for product URLs."

    def add_arguments(self, parser):
        parser.add_argument("category_url", type=str, help="URL of the category page (e.g. softwaresuggest.com/crm-software)")
        parser.add_argument("--category", type=str, required=True, help="Slug of the category (e.g. crm)")
        parser.add_argument("--limit", type=int, default=5, help="Max number of tools to import from the page")

    def handle(self, *args, **options):
        url = options["category_url"]
        category_slug = options["category"]
        limit = options["limit"]

        if not Category.objects.filter(slug=category_slug).exists():
            self.stdout.write(self.style.ERROR(f"Category '{category_slug}' does not exist."))
            return

        self.stdout.write(self.style.NOTICE(f"Scraping category page: {url}"))
        
        # Scrape links using playwright
        product_links = self.extract_product_links(url)
        
        if not product_links:
            self.stdout.write(self.style.ERROR("No product links found on the page."))
            return
            
        self.stdout.write(self.style.SUCCESS(f"Found {len(product_links)} potential product links."))
        
        # Limit the number of imports
        links_to_import = product_links[:limit]
        self.stdout.write(self.style.NOTICE(f"Importing top {len(links_to_import)} tools..."))

        from core.models import Tool
        success_count = 0
        skipped_count = 0
        for i, link in enumerate(links_to_import, 1):
            # Try to infer slug from URL to avoid re-scraping existing tools
            inferred_slug = link.strip('/').split('/')[-1]
            if Tool.objects.filter(slug__iexact=inferred_slug).exists():
                self.stdout.write(self.style.NOTICE(f"\n[{i}/{len(links_to_import)}] Skipping {link} (Already exists in DB)"))
                skipped_count += 1
                continue
                
            self.stdout.write(f"\n[{i}/{len(links_to_import)}] Importing {link}...")
            try:
                result = import_tool_from_url(link, category_slug)
                self.stdout.write(self.style.SUCCESS(f"  [OK] Saved: {result['tool_name']}"))
                success_count += 1
                if i < len(links_to_import):
                    import time
                    self.stdout.write(f"  [WAIT] Sleeping 15s for rate limit...")
                    time.sleep(15)
            except Exception as e:
                self.stdout.write(self.style.ERROR(f"  [ERROR] Failed to import: {e}"))

        self.stdout.write(self.style.SUCCESS(f"\nBatch import complete! Successfully imported {success_count} tools. Skipped {skipped_count} existing tools."))

    def extract_product_links(self, url):
        from playwright.sync_api import sync_playwright
        from bs4 import BeautifulSoup
        
        links = []
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(headless=True)
                page = browser.new_page()
                page.goto(url, wait_until="domcontentloaded", timeout=60000)
                html = page.content()
                browser.close()
                
            soup = BeautifulSoup(html, 'html.parser')
            
            # Common non-product paths to exclude
            excludes = ['/about', '/contact', '/pricing', '/ranking-methodology', '/software', '/categories', '/blog', '/login', '/signup', '/write-review', '/vendors', '/user-login', '/tos', '/privacy']
            
            # Parse domain to ensure we stay on the same domain
            from urllib.parse import urlparse
            base_domain = urlparse(url).netloc
            
            for a in soup.find_all('a', href=True):
                href = a['href']
                
                # Normalize relative URLs
                if href.startswith('/'):
                    href = f"https://{base_domain}{href}"
                    
                # Only keep links from the same domain
                if base_domain in href:
                    path = urlparse(href).path
                    
                    # Heuristic for product pages on SoftwareSuggest:
                    # They usually have exactly one path segment (e.g. /hubspot-crm)
                    # And don't match common excluded paths
                    segments = [s for s in path.split('/') if s]
                    if len(segments) == 1 and not any(href.endswith(ex) or ex in path for ex in excludes):
                        # Ensure it's not a generic page
                        if not href.endswith(('.png', '.jpg', '.pdf')) and '#' not in href:
                            links.append(href)
                            
            # Return unique preserving order (which often maps to rank/popularity on the page)
            seen = set()
            unique_links = []
            for link in links:
                if link not in seen:
                    seen.add(link)
                    unique_links.append(link)
                    
            return unique_links
            
        except Exception as e:
            self.stdout.write(self.style.ERROR(f"Error extracting links: {e}"))
            return []
