"""
core/serializers.py — Erevna Platform

Three serializer variants per model for different use-cases:
  - List serializers (card display): lightweight, no heavy JSON blobs
  - Detail serializers: full data including features
  - Write serializers: validated input for create/update
"""

from rest_framework import serializers
from .models import Category, Tool, Review


# ──────────────────────────────────────────────────────────────────────────────
# Category
# ──────────────────────────────────────────────────────────────────────────────

class CategoryListSerializer(serializers.ModelSerializer):
    """Lightweight: for dropdown menus, badges, navigation."""

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "icon", "color", "tool_count"]


class CategoryDetailSerializer(serializers.ModelSerializer):
    """Full: includes feature_schema for building dynamic filter UIs."""

    class Meta:
        model = Category
        fields = [
            "id", "name", "slug", "icon", "color",
            "description", "feature_schema", "tool_count",
            "is_active", "created_at",
        ]


# ──────────────────────────────────────────────────────────────────────────────
# Tool
# ──────────────────────────────────────────────────────────────────────────────

class ToolCardSerializer(serializers.ModelSerializer):
    """
    Lightweight card representation for landing page grids.
    Deliberately excludes the `features` JSON blob for performance.
    """

    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    category_color = serializers.CharField(source="category.color", read_only=True)

    class Meta:
        model = Tool
        fields = [
            "id", "name", "slug", "tagline", "logo_url", "website_url",
            "category_name", "category_slug", "category_color",
            "pricing_model", "starting_price",
            "rating", "review_count",
            "is_trending", "is_featured", "is_verified",
        ]


class ToolDetailSerializer(serializers.ModelSerializer):
    """
    Full detail including the dynamic features JSON and category schema.
    Used on individual tool pages so the UI can render features dynamically.
    """

    category = CategoryDetailSerializer(read_only=True)

    class Meta:
        model = Tool
        fields = [
            "id", "name", "slug", "tagline", "description",
            "logo_url", "website_url", "category",
            "pricing_model", "starting_price",
            "rating", "review_count",
            "is_trending", "is_featured", "is_verified",
            "features",   # Full JSONB data
            "created_at", "updated_at",
        ]


class ToolWriteSerializer(serializers.ModelSerializer):
    """
    Input serializer for creating/updating tools.
    `features` is a free-form dict — validation against the category's
    feature_schema can be added here in the future.
    """

    class Meta:
        model = Tool
        fields = [
            "name", "tagline", "description", "logo_url", "website_url",
            "category", "pricing_model", "starting_price",
            "is_trending", "is_featured",
            "features",
        ]

    def validate_features(self, value):
        """
        Optionally validate features against the category's schema.
        Currently permissive — extend this for strict validation.
        """
        if not isinstance(value, dict):
            raise serializers.ValidationError("`features` must be a JSON object.")
        return value


# ──────────────────────────────────────────────────────────────────────────────
# Review
# ──────────────────────────────────────────────────────────────────────────────

class ReviewSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = [
            "id", "tool", "rating", "title", "body",
            "author_name", "author_role", "company_size",
            "is_verified", "created_at",
        ]
        read_only_fields = ["id", "is_verified", "created_at"]


# ──────────────────────────────────────────────────────────────────────────────
# Tool URL Importer
# ──────────────────────────────────────────────────────────────────────────────

class ToolImportSerializer(serializers.Serializer):
    """
    Input serializer for the POST /api/v1/tools/import/ endpoint.
    Accepts a URL and a category slug, runs the AI import pipeline.
    """
    url = serializers.URLField(
        help_text="Full URL of the tool's website or product page."
    )
    category_slug = serializers.SlugField(
        help_text="Slug of the category to assign this tool to (e.g. 'crm')."
    )

    def validate_category_slug(self, value):
        if not Category.objects.filter(slug=value).exists():
            available = list(Category.objects.values_list("slug", flat=True))
            raise serializers.ValidationError(
                f"Category '{value}' not found. Available: {', '.join(available)}"
            )
        return value
