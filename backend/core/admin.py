"""core/admin.py — Admin configuration for the Erevna platform."""

from django.contrib import admin
from django.http import HttpResponseRedirect
from django.urls import path, reverse
from django.utils.html import format_html
from django.contrib import messages

from .models import Category, Tool, Review


# ── Category Admin ────────────────────────────────────────────────────────────

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "icon", "color_swatch", "tool_count", "is_active"]
    list_filter = ["is_active"]
    search_fields = ["name", "description"]
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ["tool_count", "created_at", "updated_at"]

    def color_swatch(self, obj):
        return format_html(
            '<span style="display:inline-block;width:16px;height:16px;'
            'background:{};border-radius:3px;"></span> {}',
            obj.color, obj.color,
        )
    color_swatch.short_description = "Color"


# ── Tool Admin ────────────────────────────────────────────────────────────────

IMPORT_FORM_HTML = """
<div style="
    background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
    border: 1px solid #0f3460;
    border-radius: 12px;
    padding: 24px 28px;
    margin: 0 0 24px 0;
    color: #e0e0e0;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
">
    <h2 style="margin: 0 0 6px 0; color: #4fc3f7; font-size: 18px; font-weight: 700;">
        ⚡ AI Tool Importer
    </h2>
    <p style="margin: 0 0 18px 0; color: #9e9e9e; font-size: 13px;">
        Paste any SaaS website, Capterra listing, or product page URL.
        Playwright will scrape it and Gemini AI will extract the data automatically.
    </p>
    <form method="post" action="{import_url}">
        {csrf}
        <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end;">
            <div style="flex: 3; min-width: 260px;">
                <label style="display: block; font-size: 11px; color: #78909c; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px;">
                    Product URL
                </label>
                <input
                    type="url" name="import_url" required
                    placeholder="https://notion.so"
                    style="width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #263238;
                           background: #0d1117; color: #e0e0e0; font-size: 14px; box-sizing: border-box;"
                />
            </div>
            <div style="flex: 1; min-width: 160px;">
                <label style="display: block; font-size: 11px; color: #78909c; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 0.5px;">
                    Category
                </label>
                <select name="import_category"
                    style="width: 100%; padding: 10px 14px; border-radius: 8px; border: 1px solid #263238;
                           background: #0d1117; color: #e0e0e0; font-size: 14px; box-sizing: border-box;">
                    {category_options}
                </select>
            </div>
            <div>
                <button type="submit"
                    style="padding: 10px 22px; background: linear-gradient(135deg, #4fc3f7, #0288d1);
                           color: white; border: none; border-radius: 8px; font-size: 14px;
                           font-weight: 600; cursor: pointer; white-space: nowrap;">
                    🚀 Import Tool
                </button>
            </div>
        </div>
    </form>
</div>
"""


@admin.register(Tool)
class ToolAdmin(admin.ModelAdmin):
    list_display = [
        "name", "category", "pricing_model", "rating",
        "review_count", "is_trending", "is_featured", "is_verified",
    ]
    list_filter = ["category", "pricing_model", "is_trending", "is_featured", "is_verified"]
    search_fields = ["name", "tagline", "description"]
    prepopulated_fields = {"slug": ("name",)}
    readonly_fields = ["created_at", "updated_at"]
    list_editable = ["is_trending", "is_featured"]
    fieldsets = (
        ("Identity", {
            "fields": ("name", "slug", "tagline", "description", "logo_url", "website_url"),
        }),
        ("Classification", {
            "fields": ("category", "pricing_model", "starting_price"),
        }),
        ("Status & Metrics", {
            "fields": ("rating", "review_count", "is_trending", "is_featured", "is_verified"),
        }),
        ("Dynamic Features (JSONB)", {
            "fields": ("features",),
            "description": (
                "Store category-specific feature data here. Keys must match "
                "the parent Category's feature_schema fields."
            ),
        }),
        ("Timestamps", {
            "fields": ("created_at", "updated_at"),
            "classes": ("collapse",),
        }),
    )

    # ── Custom URL for import POST ────────────────────────────────────────────

    def get_urls(self):
        urls = super().get_urls()
        custom = [
            path("import-url/", self.admin_site.admin_view(self.import_url_view), name="tool-import-url"),
        ]
        return custom + urls

    def import_url_view(self, request):
        """Handle the import form POST from the changelist page."""
        if request.method != "POST":
            self.message_user(request, "Invalid request method.", level=messages.ERROR)
            return HttpResponseRedirect(reverse("admin:core_tool_changelist"))

        url = request.POST.get("import_url", "").strip()
        category_slug = request.POST.get("import_category", "").strip()

        if not url or not category_slug:
            self.message_user(request, "Both URL and category are required.", level=messages.ERROR)
            return HttpResponseRedirect(reverse("admin:core_tool_changelist"))

        try:
            from core.importer import import_tool_from_url
            result = import_tool_from_url(url, category_slug)
            action = "Created" if result["created"] else "Updated"
            self.message_user(
                request,
                f"✅ {action}: \"{result['tool_name']}\" imported successfully into {category_slug}.",
                level=messages.SUCCESS,
            )
        except ValueError as exc:
            self.message_user(request, f"❌ Configuration error: {exc}", level=messages.ERROR)
        except RuntimeError as exc:
            self.message_user(request, f"❌ Import failed: {exc}", level=messages.ERROR)
        except Exception as exc:
            self.message_user(request, f"❌ Unexpected error: {exc}", level=messages.ERROR)

        return HttpResponseRedirect(reverse("admin:core_tool_changelist"))

    # ── Inject the import form above the changelist ───────────────────────────

    def changelist_view(self, request, extra_context=None):
        from django.middleware.csrf import get_token
        from .models import Category as Cat

        csrf_token = get_token(request)
        csrf_input = f'<input type="hidden" name="csrfmiddlewaretoken" value="{csrf_token}">'
        import_url = reverse("admin:tool-import-url")

        categories = Cat.objects.filter(is_active=True).order_by("name")
        options = "".join(
            f'<option value="{c.slug}">{c.icon} {c.name}</option>'
            for c in categories
        )

        import_form_html = IMPORT_FORM_HTML.format(
            import_url=import_url,
            csrf=csrf_input,
            category_options=options,
        )

        extra_context = extra_context or {}
        extra_context["import_form_html"] = import_form_html
        return super().changelist_view(request, extra_context=extra_context)

    class Media:
        # Inject the import form HTML above the results table via JS
        js = ("admin/js/tool_import_inject.js",)


# ── Review Admin ──────────────────────────────────────────────────────────────

@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["author_name", "tool", "rating", "title", "is_verified", "created_at"]
    list_filter = ["rating", "is_verified", "tool__category"]
    search_fields = ["author_name", "title", "body", "tool__name"]
    readonly_fields = ["created_at"]

