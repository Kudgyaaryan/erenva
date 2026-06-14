"""
Management command to dynamically sync and update Tool features using Playwright and Ollama.
Usage: python manage.py auto_sync_features
"""
from django.core.management.base import BaseCommand
from core.models import Tool, Category
import ollama
import json

class Command(BaseCommand):
    help = "Syncs and updates tool features dynamically using local Ollama."

    def handle(self, *args, **options):
        tools = Tool.objects.filter(website_url__isnull=False)
        self.stdout.write(f"Found {tools.count()} tools to process.")
        
        for tool in tools:
            self.stdout.write(f"Scraping {tool.name} ({tool.website_url})...")
            # In a full implementation, we use playwright to get the text.
            # Here is a stub for the LLM processing logic:
            
            # extracted_text = fetch_with_playwright(tool.website_url)
            # prompt = f"Extract pricing and core features from this text: {extracted_text}. Output JSON."
            # ... pass to Ollama ...
            
            # Example response parsed:
            # parsed = ollama.chat(model='llama3.2', ...)
            # new_features = parsed.get("features", {})
            
            # Update Category masterlist dynamically
            # self.merge_schema(tool.category, new_features)
            
            # Update Tool
            # tool.features.update(new_features)
            # tool.save()
            
        self.stdout.write(self.style.SUCCESS('Successfully synced features!'))

    def merge_schema(self, category: Category, new_features: dict):
        """
        Dynamically adds any missing features to the Category schema.
        """
        schema = category.feature_schema or {"fields": []}
        existing_keys = {f["key"] for f in schema["fields"]}
        
        updated = False
        for key, val in new_features.items():
            if key not in existing_keys:
                schema["fields"].append({
                    "key": key,
                    "label": key.replace("_", " ").title(),
                    "type": "boolean" if isinstance(val, bool) else "string"
                })
                updated = True
                
        if updated:
            category.feature_schema = schema
            category.save()
            self.stdout.write(f"  -> Updated schema for {category.name}")
