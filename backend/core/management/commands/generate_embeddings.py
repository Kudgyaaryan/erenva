import json
from django.core.management.base import BaseCommand
from core.models import Tool
from core.embedder import embedder

class Command(BaseCommand):
    help = 'Generates semantic vectors for all tools in the database.'

    def handle(self, *args, **options):
        tools = Tool.objects.all()
        total = tools.count()
        
        self.stdout.write(self.style.SUCCESS(f'Found {total} tools. Generating embeddings...'))
        
        for i, tool in enumerate(tools):
            # Create a rich text representation of the tool's conceptual meaning
            text_parts = [
                tool.name,
                tool.category.name if tool.category else "",
                tool.tagline,
                tool.description,
            ]
            
            # Add features to the text corpus
            for key, val in tool.features.items():
                if isinstance(val, bool) and val:
                    # e.g., 'mobile_app': True -> 'mobile app'
                    text_parts.append(key.replace('_', ' '))
                elif not isinstance(val, bool) and val not in (None, "", [], {}):
                    # e.g., 'free_trial_days': 14 -> 'free trial days 14'
                    text_parts.append(f"{key.replace('_', ' ')} {val}")
            
            # Combine into one document
            document_text = " ".join(text_parts)
            
            # Generate vector
            tool.embedding = embedder.get_embedding(document_text)
            tool.save(update_fields=['embedding'])
            
            if (i + 1) % 10 == 0 or (i + 1) == total:
                self.stdout.write(f'Processed {i + 1}/{total} tools')

        self.stdout.write(self.style.SUCCESS('Successfully updated all embeddings!'))
