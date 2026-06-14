"""core/urls.py — API router for the core app."""

from rest_framework.routers import DefaultRouter
from django.urls import path, include
from .views import CategoryViewSet, ToolViewSet, ReviewViewSet
from . import dev_views

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"tools", ToolViewSet, basename="tool")

urlpatterns = [
    path("", include(router.urls)),
    # Nested reviews: /api/v1/tools/<slug>/reviews/
    path(
        "tools/<str:tool_slug>/reviews/",
        ReviewViewSet.as_view({"get": "list", "post": "create"}),
        name="tool-reviews",
    ),
    
    # Dev APIs for testing verification pipeline
    path("dev/dummy-site/", dev_views.get_dummy_site, name="dummy-site-html"),
    path("dev/dummy-site/update/", dev_views.manage_dummy_site, name="dummy-site-update"),
    path("dev/force-verification/", dev_views.force_verification, name="force-verification"),
    path("dev/verification-logs/", dev_views.get_verification_logs, name="dev-verification-logs"),
    path("dev/authorize-update/", dev_views.authorize_update, name="dev-authorize-update"),
    path("dev/extract-features/", dev_views.extract_raw_features, name="extract-features"),
    path("dev/save-extracted-tool/", dev_views.save_extracted_tool, name="save-extracted-tool"),
]
