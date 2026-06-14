"""
core/models.py — Erevna SaaS Comparison Platform

Dynamic, JSONB-powered schema design:
  - Category.feature_schema defines WHAT fields a category has (schema registry)
  - Tool.features stores actual category-specific data (no new columns ever needed)

To add a new software category (e.g., "HR Software"):
  1. Create a Category with a feature_schema JSON defining its fields
  2. Add Tools with a features JSON blob matching those fields
  ✅ Zero database migrations required for new categories or fields.
"""

from django.db import models
from django.utils.text import slugify
from django.core.validators import MinValueValidator, MaxValueValidator


class Category(models.Model):
    """
    A software category (e.g., CRM, Project Management, HR Software).

    feature_schema example:
    {
        "fields": [
            {"key": "pipeline_stages",  "label": "Pipeline Stages",    "type": "number"},
            {"key": "email_integration","label": "Email Integration",   "type": "boolean"},
            {"key": "integrations",     "label": "Integrations",        "type": "list"},
            {"key": "mobile_app",       "label": "Mobile App",          "type": "boolean"},
            {"key": "api_access",       "label": "API Access",          "type": "boolean"}
        ]
    }

    Adding a new field to a category = updating this JSON only. No migration.
    """

    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=120, unique=True, blank=True)
    icon = models.CharField(
        max_length=50,
        blank=True,
        help_text="Emoji or icon identifier, e.g. '📊' or 'chart-bar'",
    )
    description = models.TextField(blank=True)
    color = models.CharField(
        max_length=20,
        default="#4285F4",
        help_text="Hex color for UI accent. Google palette recommended.",
    )

    # ── The schema registry ──────────────────────────────────────────────────
    feature_schema = models.JSONField(
        default=dict,
        help_text=(
            "Defines the fields available for tools in this category. "
            'Structure: {"fields": [{"key": str, "label": str, "type": str}]}'
        ),
    )

    tool_count = models.PositiveIntegerField(default=0)  # denormalized for performance
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    def get_feature_fields(self):
        """Returns the list of field definitions for this category."""
        return self.feature_schema.get("fields", [])


class Tool(models.Model):
    """
    A software product/tool listed on the platform.

    features JSON example for a CRM tool:
    {
        "pipeline_stages": 5,
        "email_integration": true,
        "integrations": ["Slack", "Zapier", "HubSpot"],
        "mobile_app": true,
        "api_access": true,
        "free_trial_days": 14
    }

    For an HR tool the same field would contain entirely different keys.
    The Category.feature_schema tells the UI how to render these.

    Scalability: Add new categories/features without ANY schema migration.
    """

    PRICING_CHOICES = [
        ("free", "Free"),
        ("freemium", "Freemium"),
        ("paid", "Paid"),
        ("open_source", "Open Source"),
        ("contact_sales", "Contact Sales"),
    ]

    # ── Core identity ────────────────────────────────────────────────────────
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    tagline = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    logo_url = models.URLField(blank=True)
    website_url = models.URLField(blank=True)

    # ── Categorisation ───────────────────────────────────────────────────────
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        related_name="tools",
    )

    # ── Pricing ──────────────────────────────────────────────────────────────
    pricing_model = models.CharField(
        max_length=20, choices=PRICING_CHOICES, default="paid"
    )
    starting_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True,
        help_text="Monthly price in USD. Null if contact-sales or free.",
    )

    # ── Ratings & Discovery ──────────────────────────────────────────────────
    rating = models.DecimalField(
        max_digits=3,
        decimal_places=1,
        default=0.0,
        validators=[MinValueValidator(0.0), MaxValueValidator(5.0)],
    )
    review_count = models.PositiveIntegerField(default=0)
    is_trending = models.BooleanField(default=False, db_index=True)
    is_featured = models.BooleanField(default=False, db_index=True)
    is_verified = models.BooleanField(
        default=False, help_text="Vendor has claimed and verified this profile."
    )

    # ── Dynamic Category-Specific Features (JSONB) ───────────────────────────
    features = models.JSONField(
        default=dict,
        help_text=(
            "Category-specific feature data. Keys must align with the "
            "parent Category's feature_schema. "
            "Example: {\"pipeline_stages\": 5, \"mobile_app\": true}"
        ),
    )

    # ── Semantic Search Vector ───────────────────────────────────────────────
    embedding = models.JSONField(
        default=list,
        blank=True,
        help_text="Mathematical vector representation for semantic search."
    )

    # ── Metadata ─────────────────────────────────────────────────────────────
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-rating", "-review_count"]
        indexes = [
            models.Index(fields=["is_trending"]),
            models.Index(fields=["is_featured"]),
            models.Index(fields=["category", "rating"]),
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    def get_feature_value(self, key, default=None):
        """Safely retrieve a specific feature value by key."""
        return self.features.get(key, default)


class Review(models.Model):
    """
    User review for a Tool. Kept lightweight for now.
    """

    RATING_CHOICES = [(i, str(i)) for i in range(1, 6)]

    tool = models.ForeignKey(Tool, on_delete=models.CASCADE, related_name="reviews")
    rating = models.PositiveSmallIntegerField(choices=RATING_CHOICES)
    title = models.CharField(max_length=200, blank=True)
    body = models.TextField()
    author_name = models.CharField(max_length=100, blank=True, default="Anonymous")
    author_role = models.CharField(max_length=100, blank=True)
    company_size = models.CharField(max_length=50, blank=True)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.author_name} on {self.tool.name} ({self.rating}★)"


class SoftwareVerification(models.Model):
    """
    Tracks the verification status of a software tool over time.
    """
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('changed', 'Changed'),
        ('error', 'Error'),
    ]

    tool = models.ForeignKey(Tool, on_delete=models.CASCADE, related_name="verifications")
    last_checked_at = models.DateTimeField(auto_now=True)
    last_changed_at = models.DateTimeField(null=True, blank=True)
    content_hash = models.CharField(max_length=64)
    change_count = models.IntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')

    class Meta:
        ordering = ["-last_checked_at"]

    def __str__(self):
        return f"Verification for {self.tool.name} ({self.status})"


class SoftwareSnapshot(models.Model):
    """
    Stores historical snapshots of the software's webpage for comparison.
    """
    tool = models.ForeignKey(Tool, on_delete=models.CASCADE, related_name="snapshots")
    checked_at = models.DateTimeField(auto_now_add=True)
    page_content = models.TextField()
    content_hash = models.CharField(max_length=64)
    extracted_data = models.JSONField(default=dict, blank=True, null=True)

    class Meta:
        ordering = ["-checked_at"]

    def __str__(self):
        return f"Snapshot of {self.tool.name} at {self.checked_at}"


class DummySiteContent(models.Model):
    """
    Singleton model to hold HTML content for the dummy site testing endpoint.
    """
    content = models.TextField(default="<html><body><h1>Dummy Test CRM</h1><p>The best CRM for small businesses.</p><h2>Pricing</h2><p>Starting at $49.00/month</p><h2>Features</h2><ul><li>5 Pipeline Stages</li><li>Email Integration Included</li><li>Mobile App Available</li></ul></body></html>")
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        self.pk = 1  # Force singleton
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, created = cls.objects.get_or_create(pk=1)
        return obj

    def __str__(self):
        return "Dummy Site Content"
