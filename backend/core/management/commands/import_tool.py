"""
core/management/commands/import_tool.py

Django management command to import a tool from any URL using AI.

Usage:
  python manage.py import_tool <url> --category <category-slug>

Examples:
  python manage.py import_tool https://notion.so --category project-management
  python manage.py import_tool https://slack.com --category communication
  python manage.py import_tool https://hubspot.com --category crm
"""

from django.core.management.base import BaseCommand, CommandError

from core.importer import import_tool_from_url
from core.models import Category


class Command(BaseCommand):
    help = "Import a tool from a URL using AI-powered extraction."

    def add_arguments(self, parser):
        parser.add_argument(
            "url",
            type=str,
            help="The URL of the tool's website or product page to import.",
        )
        parser.add_argument(
            "--category",
            "-c",
            type=str,
            required=True,
            help="Slug of the category to assign this tool to (e.g. 'crm', 'project-management').",
        )

    def handle(self, *args, **options):
        url = options["url"]
        category_slug = options["category"]

        # Validate category exists before doing any work
        if not Category.objects.filter(slug=category_slug).exists():
            available = list(Category.objects.values_list("slug", flat=True))
            raise CommandError(
                f"Category '{category_slug}' not found.\n"
                f"Available categories: {', '.join(available)}"
            )

        self.stdout.write(f"\n[URL]      {url}")
        self.stdout.write(f"[Category] {category_slug}\n")
        self.stdout.write("-" * 50)

        try:
            self.stdout.write("[1/3] Fetching page with Playwright...")
            result = import_tool_from_url(url, category_slug)

            self.stdout.write("[2/3] Extracting data with Gemini AI...")
            self.stdout.write("[3/3] Saving to database...")
            self.stdout.write("-" * 50)

            action = "Created" if result["created"] else "Updated"
            self.stdout.write(
                self.style.SUCCESS(
                    f"\n[OK] {action}: {result['tool_name']} (/{result['tool_slug']})\n"
                    f"     Category: {result['category']}\n"
                    f"     View at: http://localhost:8000/api/v1/tools/{result['tool_slug']}/\n"
                )
            )

        except ValueError as exc:
            raise CommandError(f"Configuration error: {exc}")
        except RuntimeError as exc:
            raise CommandError(f"Import failed: {exc}")
        except Exception as exc:
            raise CommandError(f"Unexpected error: {exc}")
