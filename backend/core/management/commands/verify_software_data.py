import logging
from datetime import timedelta
from django.utils import timezone
from django.core.management.base import BaseCommand
from core.models import Tool, SoftwareVerification, SoftwareSnapshot
from core.verification.services import (
    scrape_software_page,
    generate_content_hash,
    compare_hashes,
    save_snapshot,
    analyze_changes_with_ollama
)

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Verifies software data by scraping websites, checking for changes, and analyzing with Ollama.'

    def handle(self, *args, **options):
        self.stdout.write("Starting automated software data verification...")
        
        # Get all tools that have a website URL
        tools_to_check = Tool.objects.filter(website_url__isnull=False).exclude(website_url__exact='')
        
        self.stdout.write(f"Found {tools_to_check.count()} tools to potentially verify.")
        
        now = timezone.now()
        seven_days_ago = now - timedelta(days=7)
        
        processed_count = 0
        changed_count = 0
        error_count = 0

        for tool in tools_to_check:
            # Check if we need to verify this tool
            verification, created = SoftwareVerification.objects.get_or_create(
                tool=tool,
                defaults={'status': 'pending', 'content_hash': ''}
            )
            
            # If we recently checked it, skip (unless it's never been checked)
            if not created and verification.last_checked_at > seven_days_ago and verification.status != 'pending':
                continue
                
            self.stdout.write(f"Verifying {tool.name} ({tool.website_url})...")
            
            try:
                # 1. Scrape the page
                page_content = scrape_software_page(tool.website_url)
                if not page_content:
                    raise Exception("Failed to scrape content or page is empty.")
                    
                # 2. Generate content hash
                new_hash = generate_content_hash(page_content)
                
                # 3. Compare hashes
                old_hash = verification.content_hash
                has_changed = compare_hashes(old_hash, new_hash)
                
                if not has_changed:
                    # No changes detected
                    verification.last_checked_at = now
                    verification.status = 'verified'
                    verification.save()
                    self.stdout.write(self.style.SUCCESS(f"[{tool.name}] Verified. No changes."))
                else:
                    # Content has changed
                    self.stdout.write(self.style.WARNING(f"[{tool.name}] Content changed. Analyzing..."))
                    
                    # Try to get previous snapshot content for Ollama
                    previous_snapshot = SoftwareSnapshot.objects.filter(tool=tool).order_by('-checked_at').first()
                    old_content = previous_snapshot.page_content if previous_snapshot else ""
                    
                    # We might not have old content if this is the first scrape
                    if not old_content:
                        self.stdout.write(f"[{tool.name}] First scrape. Saving snapshot.")
                        save_snapshot(tool, page_content, new_hash)
                        
                        verification.content_hash = new_hash
                        verification.last_checked_at = now
                        verification.status = 'verified'
                        verification.save()
                        
                        processed_count += 1
                        continue

                    # Analyze changes with Ollama
                    ollama_result = analyze_changes_with_ollama(old_content, page_content)
                    
                    # Save snapshot with extracted data
                    save_snapshot(tool, page_content, new_hash, extracted_data=ollama_result)
                    
                    # Update verification record
                    verification.content_hash = new_hash
                    verification.last_checked_at = now
                    
                    if ollama_result.get('meaningful_change'):
                        verification.last_changed_at = now
                        verification.change_count += 1
                        verification.status = 'changed'
                        
                        # Log the changes
                        summary = ollama_result.get('summary', '')
                        self.stdout.write(self.style.WARNING(f"[{tool.name}] Meaningful changes detected: {summary}"))
                        changed_count += 1
                    else:
                        verification.status = 'verified'
                        self.stdout.write(self.style.SUCCESS(f"[{tool.name}] Only trivial changes detected."))
                        
                    verification.save()
                    
                processed_count += 1
                
            except Exception as e:
                logger.error(f"Error verifying {tool.name}: {e}")
                self.stdout.write(self.style.ERROR(f"[{tool.name}] Error: {e}"))
                verification.status = 'error'
                verification.save()
                error_count += 1

        self.stdout.write(self.style.SUCCESS(
            f"Verification complete. Processed: {processed_count}, "
            f"Meaningful Changes: {changed_count}, Errors: {error_count}"
        ))
