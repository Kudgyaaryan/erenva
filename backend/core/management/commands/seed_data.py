"""
core/management/commands/seed_data.py

Run: python manage.py seed_data

Seeds the database with sample categories (using dynamic feature schemas)
and sample tools (with features JSON). Demonstrates the scalability of
the JSONB approach — adding a new category here requires ZERO migrations.
"""

from django.core.management.base import BaseCommand
from core.models import Category, Tool


CATEGORIES = [
    {
        "name": "CRM",
        "slug": "crm",
        "icon": "🤝",
        "color": "#4285F4",
        "description": "Customer Relationship Management software",
        "feature_schema": {
            "fields": [
                {"key": "pipeline_stages", "label": "Pipeline Stages", "type": "number"},
                {"key": "email_integration", "label": "Email Integration", "type": "boolean"},
                {"key": "mobile_app", "label": "Mobile App", "type": "boolean"},
                {"key": "api_access", "label": "API Access", "type": "boolean"},
                {"key": "integrations", "label": "Integrations", "type": "list"},
            ]
        },
    },
    {
        "name": "Project Management",
        "slug": "project-management",
        "icon": "📋",
        "color": "#34A853",
        "description": "Plan, track, and ship projects efficiently",
        "feature_schema": {
            "fields": [
                {"key": "kanban_board", "label": "Kanban Board", "type": "boolean"},
                {"key": "gantt_chart", "label": "Gantt Chart", "type": "boolean"},
                {"key": "time_tracking", "label": "Time Tracking", "type": "boolean"},
                {"key": "max_projects", "label": "Max Projects", "type": "number"},
                {"key": "integrations", "label": "Integrations", "type": "list"},
            ]
        },
    },
    {
        "name": "Marketing Automation",
        "slug": "marketing-automation",
        "icon": "📣",
        "color": "#FBBC04",
        "description": "Automate your marketing campaigns and workflows",
        "feature_schema": {
            "fields": [
                {"key": "email_campaigns", "label": "Email Campaigns", "type": "boolean"},
                {"key": "ab_testing", "label": "A/B Testing", "type": "boolean"},
                {"key": "landing_pages", "label": "Landing Pages", "type": "boolean"},
                {"key": "crm_sync", "label": "CRM Sync", "type": "boolean"},
                {"key": "monthly_emails", "label": "Monthly Email Limit", "type": "number"},
            ]
        },
    },
    {
        "name": "HR Software",
        "slug": "hr-software",
        "icon": "👥",
        "color": "#EA4335",
        "description": "Manage employees, payroll, and recruiting",
        "feature_schema": {
            "fields": [
                {"key": "payroll", "label": "Payroll Management", "type": "boolean"},
                {"key": "recruiting", "label": "Recruiting Module", "type": "boolean"},
                {"key": "performance_reviews", "label": "Performance Reviews", "type": "boolean"},
                {"key": "time_off_tracking", "label": "Time-Off Tracking", "type": "boolean"},
                {"key": "max_employees", "label": "Max Employees", "type": "number"},
            ]
        },
    },
    {
        "name": "Communication",
        "slug": "communication",
        "icon": "💬",
        "color": "#9C27B0",
        "description": "Team messaging and video conferencing",
        "feature_schema": {
            "fields": [
                {"key": "video_calls", "label": "Video Calls", "type": "boolean"},
                {"key": "file_sharing", "label": "File Sharing", "type": "boolean"},
                {"key": "screen_sharing", "label": "Screen Sharing", "type": "boolean"},
                {"key": "max_participants", "label": "Max Participants", "type": "number"},
                {"key": "integrations", "label": "Integrations", "type": "list"},
            ]
        },
    },
]

TOOLS = [
    # ── CRM Tools ──────────────────────────────────────────────────────────
    {
        "name": "Salesforce",
        "slug": "salesforce",
        "tagline": "The world's #1 CRM platform",
        "category_slug": "crm",
        "pricing_model": "paid",
        "starting_price": 25.00,
        "rating": 4.4,
        "review_count": 18432,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/salesforce.com",
        "website_url": "https://salesforce.com",
        "features": {
            "pipeline_stages": 10,
            "email_integration": True,
            "mobile_app": True,
            "api_access": True,
            "integrations": ["Slack", "Gmail", "Outlook", "Zapier", "HubSpot"],
        },
    },
    {
        "name": "HubSpot CRM",
        "slug": "hubspot-crm",
        "tagline": "Free CRM with powerful marketing tools built in",
        "category_slug": "crm",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.5,
        "review_count": 11203,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/hubspot.com",
        "website_url": "https://hubspot.com",
        "features": {
            "pipeline_stages": 7,
            "email_integration": True,
            "mobile_app": True,
            "api_access": True,
            "integrations": ["Gmail", "Outlook", "Zapier", "Slack"],
        },
    },
    {
        "name": "Pipedrive",
        "slug": "pipedrive",
        "tagline": "Sales CRM built by salespeople, for salespeople",
        "category_slug": "crm",
        "pricing_model": "paid",
        "starting_price": 14.90,
        "rating": 4.3,
        "review_count": 5847,
        "is_trending": False,
        "is_featured": False,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/pipedrive.com",
        "website_url": "https://pipedrive.com",
        "features": {
            "pipeline_stages": 5,
            "email_integration": True,
            "mobile_app": True,
            "api_access": True,
            "integrations": ["Gmail", "Trello", "Slack", "Zapier"],
        },
    },
    # ── Project Management ─────────────────────────────────────────────────
    {
        "name": "Notion",
        "slug": "notion",
        "tagline": "All-in-one workspace for notes, tasks, wikis, and databases",
        "category_slug": "project-management",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.7,
        "review_count": 9821,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/notion.so",
        "website_url": "https://notion.so",
        "features": {
            "kanban_board": True,
            "gantt_chart": False,
            "time_tracking": False,
            "max_projects": 999,
            "integrations": ["Slack", "GitHub", "Figma", "Google Drive"],
        },
    },
    {
        "name": "Asana",
        "slug": "asana",
        "tagline": "Manage your team's work, projects, and tasks online",
        "category_slug": "project-management",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.5,
        "review_count": 12003,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/asana.com",
        "website_url": "https://asana.com",
        "features": {
            "kanban_board": True,
            "gantt_chart": True,
            "time_tracking": True,
            "max_projects": 999,
            "integrations": ["Slack", "Google Drive", "GitHub", "Zoom", "Zapier"],
        },
    },
    {
        "name": "Linear",
        "slug": "linear",
        "tagline": "The issue tracker built for high-performance teams",
        "category_slug": "project-management",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.8,
        "review_count": 3210,
        "is_trending": True,
        "is_featured": False,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/linear.app",
        "website_url": "https://linear.app",
        "features": {
            "kanban_board": True,
            "gantt_chart": True,
            "time_tracking": False,
            "max_projects": 999,
            "integrations": ["GitHub", "GitLab", "Figma", "Slack", "Sentry"],
        },
    },
    # ── Marketing Automation ───────────────────────────────────────────────
    {
        "name": "Mailchimp",
        "slug": "mailchimp",
        "tagline": "Turn emails into revenue with marketing automation",
        "category_slug": "marketing-automation",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.3,
        "review_count": 14502,
        "is_trending": False,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/mailchimp.com",
        "website_url": "https://mailchimp.com",
        "features": {
            "email_campaigns": True,
            "ab_testing": True,
            "landing_pages": True,
            "crm_sync": True,
            "monthly_emails": 10000,
        },
    },
    # ── Communication ──────────────────────────────────────────────────────
    {
        "name": "Slack",
        "slug": "slack",
        "tagline": "Where work happens — team messaging reimagined",
        "category_slug": "communication",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.5,
        "review_count": 32104,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/slack.com",
        "website_url": "https://slack.com",
        "features": {
            "video_calls": True,
            "file_sharing": True,
            "screen_sharing": True,
            "max_participants": 50,
            "integrations": ["Google Drive", "GitHub", "Asana", "Zoom", "Salesforce"],
        },
    },
    {
        "name": "Zoom",
        "slug": "zoom",
        "tagline": "Video conferencing and collaboration that just works",
        "category_slug": "communication",
        "pricing_model": "freemium",
        "starting_price": 0.00,
        "rating": 4.6,
        "review_count": 54872,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/zoom.us",
        "website_url": "https://zoom.us",
        "features": {
            "video_calls": True,
            "file_sharing": True,
            "screen_sharing": True,
            "max_participants": 1000,
            "integrations": ["Slack", "Google Calendar", "Outlook", "Salesforce"],
        },
    },
    # ── HR Software ────────────────────────────────────────────────────────
    {
        "name": "BambooHR",
        "slug": "bamboohr",
        "tagline": "HR software that makes HR people love their jobs",
        "category_slug": "hr-software",
        "pricing_model": "paid",
        "starting_price": 6.00,
        "rating": 4.4,
        "review_count": 3209,
        "is_trending": False,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/bamboohr.com",
        "website_url": "https://bamboohr.com",
        "features": {
            "payroll": True,
            "recruiting": True,
            "performance_reviews": True,
            "time_off_tracking": True,
            "max_employees": 10000,
        },
    },
    {
        "name": "Gusto",
        "slug": "gusto",
        "tagline": "Modern HR, payroll, and benefits for your business",
        "category_slug": "hr-software",
        "pricing_model": "paid",
        "starting_price": 40.00,
        "rating": 4.6,
        "review_count": 5214,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/gusto.com",
        "website_url": "https://gusto.com",
        "features": {
            "payroll": True,
            "recruiting": False,
            "performance_reviews": True,
            "time_off_tracking": True,
            "max_employees": 1000,
        },
    },
    {
        "name": "Rippling",
        "slug": "rippling",
        "tagline": "Magically simplify HR, IT, and Finance",
        "category_slug": "hr-software",
        "pricing_model": "paid",
        "starting_price": 8.00,
        "rating": 4.8,
        "review_count": 2105,
        "is_trending": True,
        "is_featured": False,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/rippling.com",
        "website_url": "https://rippling.com",
        "features": {
            "payroll": True,
            "recruiting": True,
            "performance_reviews": True,
            "time_off_tracking": True,
            "max_employees": 5000,
        },
    },
    {
        "name": "Workday",
        "slug": "workday",
        "tagline": "Enterprise cloud applications for finance and HR",
        "category_slug": "hr-software",
        "pricing_model": "paid",
        "starting_price": 100.00,
        "rating": 4.1,
        "review_count": 1845,
        "is_trending": False,
        "is_featured": False,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/workday.com",
        "website_url": "https://workday.com",
        "features": {
            "payroll": True,
            "recruiting": True,
            "performance_reviews": True,
            "time_off_tracking": True,
            "max_employees": 99999,
        },
    },
    {
        "name": "Deel",
        "slug": "deel",
        "tagline": "Global payroll and compliance built for remote teams",
        "category_slug": "hr-software",
        "pricing_model": "paid",
        "starting_price": 49.00,
        "rating": 4.7,
        "review_count": 1432,
        "is_trending": True,
        "is_featured": True,
        "is_verified": True,
        "logo_url": "https://logo.clearbit.com/deel.com",
        "website_url": "https://deel.com",
        "features": {
            "payroll": True,
            "recruiting": False,
            "performance_reviews": False,
            "time_off_tracking": True,
            "max_employees": 5000,
        },
    },
]


class Command(BaseCommand):
    help = "Seeds the database with sample categories and tools."

    def handle(self, *args, **options):
        self.stdout.write("🌱 Seeding categories...")

        category_map = {}
        for cat_data in CATEGORIES:
            cat, created = Category.objects.update_or_create(
                slug=cat_data["slug"],
                defaults=cat_data,
            )
            category_map[cat.slug] = cat
            status = "Created" if created else "Updated"
            self.stdout.write(f"  {status}: {cat.name}")

        self.stdout.write("\n🌱 Seeding tools...")
        for tool_data in TOOLS:
            cat_slug = tool_data.pop("category_slug")
            tool_data["category"] = category_map.get(cat_slug)
            tool, created = Tool.objects.update_or_create(
                slug=tool_data["slug"],
                defaults=tool_data,
            )
            status = "Created" if created else "Updated"
            self.stdout.write(f"  {status}: {tool.name}")

        # Update tool counts on categories
        for cat in Category.objects.all():
            cat.tool_count = cat.tools.count()
            cat.save(update_fields=["tool_count"])

        self.stdout.write(
            self.style.SUCCESS(
                f"\n✅ Done! {len(CATEGORIES)} categories, {len(TOOLS)} tools seeded."
            )
        )
