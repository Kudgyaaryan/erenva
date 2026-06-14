"""
core/views.py — Erevna Platform

ViewSets with custom actions for the landing page:
  - /api/v1/tools/trending/   → trending tools for homepage
  - /api/v1/tools/top-rated/  → highest rated tools for homepage
  - /api/v1/tools/search/     → unified search
  - /api/v1/tools/            → full list with search & category filter
  - /api/v1/categories/       → all categories
"""

from django.db.models import Q, Avg
from rest_framework import viewsets, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from .models import Category, Tool, Review
from .serializers import (
    CategoryListSerializer,
    CategoryDetailSerializer,
    ToolCardSerializer,
    ToolDetailSerializer,
    ToolWriteSerializer,
    ToolImportSerializer,
    ReviewSerializer,
)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only category endpoints.
    GET /api/v1/categories/          → list all active categories
    GET /api/v1/categories/{slug}/   → detail with feature_schema
    """

    queryset = Category.objects.filter(is_active=True).order_by("name")
    lookup_field = "slug"
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "description"]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return CategoryDetailSerializer
        return CategoryListSerializer

    @action(detail=True, methods=["get"], url_path="tools")
    def tools(self, request, slug=None):
        """
        GET /api/v1/categories/{slug}/tools/
        Returns all tools for a given category with full feature data.
        Used by the CategoryPage to render ProductListingCards.
        """
        category = self.get_object()
        tools = Tool.objects.filter(category=category).order_by("-rating", "-review_count")
        serializer = ToolDetailSerializer(tools, many=True)
        return Response(serializer.data)



class ToolViewSet(viewsets.ModelViewSet):
    """
    Full CRUD for tools + custom landing page endpoints.
    Search: /api/v1/tools/?search=slack
    Filter: /api/v1/tools/?category__slug=crm&pricing_model=free
    Order:  /api/v1/tools/?ordering=-rating
    """

    queryset = Tool.objects.select_related("category").order_by("-rating", "-review_count")
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        "category__slug": ["exact"],
        "pricing_model": ["exact", "in"],
        "is_trending": ["exact"],
        "is_featured": ["exact"],
    }
    search_fields = ["name", "tagline", "description", "category__name"]
    ordering_fields = ["rating", "review_count", "created_at", "name"]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return ToolWriteSerializer
        if self.action in ("list", "trending", "top_rated"):
            return ToolCardSerializer
        return ToolDetailSerializer

    # ── Landing Page Actions ─────────────────────────────────────────────────

    @action(detail=False, methods=["get"], url_path="trending")
    def trending(self, request):
        """
        GET /api/v1/tools/trending/?limit=10
        Returns trending tools for the homepage section.
        """
        limit = min(int(request.query_params.get("limit", 10)), 50)
        qs = self.get_queryset().filter(is_trending=True)[:limit]
        serializer = ToolCardSerializer(qs, many=True)
        return Response({"results": list(serializer.data), "count": len(serializer.data)})

    @action(detail=False, methods=["get"], url_path="top-rated")
    def top_rated(self, request):
        """
        GET /api/v1/tools/top-rated/?limit=10
        Returns top-rated tools sorted by rating desc, then review count.
        """
        limit = min(int(request.query_params.get("limit", 10)), 50)
        qs = (
            self.get_queryset()
            .filter(review_count__gt=0)
            .order_by("-rating", "-review_count")[:limit]
        )
        serializer = ToolCardSerializer(qs, many=True)
        return Response({"results": list(serializer.data), "count": len(serializer.data)})

    @action(detail=False, methods=["get"], url_path="search")
    def search_tools(self, request):
        """
        GET /api/v1/tools/search/?q=slack
        Unified search across tool names, taglines, categories.
        """
        query = request.query_params.get("q", "").strip()
        if not query:
            return Response({"results": [], "count": 0})

        import re
        escaped_query = re.escape(query)

        qs_tools = (
            Tool.objects.select_related("category")
            .filter(name__iregex=rf"\b{escaped_query}")[:10]
        )

        qs_categories = Category.objects.filter(name__iregex=rf"\b{escaped_query}")[:5]

        from .serializers import CategoryListSerializer
        
        return Response({
            "categories": CategoryListSerializer(qs_categories, many=True).data,
            "tools": ToolCardSerializer(qs_tools, many=True).data
        })

    @action(detail=False, methods=["get"], url_path="smart-search")
    def smart_search(self, request):
        """
        GET /api/v1/tools/smart-search/?q=crm software for a startup under 10000
        Supports both Semantic Vector Search (engine=semantic) and Ollama JSON extraction (engine=ollama).
        """
        query = request.query_params.get("q", "").strip()
        if not query:
            return Response({"results": [], "parsed_intent": None})

        stream = request.query_params.get("stream", "true").lower() == "true"
        # If user wants to compare, we can default non-streaming (Search bar) to Ollama, and streaming (Chatbot) to semantic
        engine = request.query_params.get("engine", "ollama" if not stream else "semantic").lower()

        if engine == "ollama":
            if not stream:
                from core.ai_search import parse_search_query
                intent = parse_search_query(query)
                qs = self._apply_search_filters(intent)
                serializer = ToolDetailSerializer(qs, many=True)
                return Response({
                    "parsed_intent": intent,
                    "results": serializer.data
                })
            else:
                from django.http import StreamingHttpResponse
                import json
                import time
                from django.db.models import Q
                def event_stream():
                    yield json.dumps({"type": "intent", "parsed_intent": {"search_intent": "Scanning database..."}}) + "\n"
                    time.sleep(0.5)

                    shown_ids = set()

                    from core.ai_search import parse_search_query
                    intent = parse_search_query(query)
                    yield json.dumps({"type": "intent", "parsed_intent": intent}) + "\n"
                    
                    qs = self._apply_search_filters(intent)
                    count = 0
                    for tool in qs:
                        if tool.id in shown_ids: continue
                        tool_data = ToolDetailSerializer(tool).data
                        shown_ids.add(tool.id)
                        yield json.dumps({"type": "tool", "tool": tool_data}) + "\n"
                    yield json.dumps({"type": "done"}) + "\n"
                
                response = StreamingHttpResponse(event_stream(), content_type="application/x-ndjson")
                response["X-Accel-Buffering"] = "no"
                return response

        # Semantic Search Branch
        import re
        
        # Simple heuristics for hard numerical constraints that vector search struggles with
        qs = Tool.objects.all()
        extracted_info = {}
        
        b_match = re.search(r'(?:under|below|max|<|cheaper than|less than|budget of|budget)\s*(?:rs\.?|inr|\$|₹|rupees)?\s*(\d+[,0-9]*)', query, re.IGNORECASE)
        if b_match:
            try:
                val = float(b_match.group(1).replace(',', ''))
                if val < 100: val *= 1000 # handle cases like "under 10k" assuming they mean thousands if number is small
                qs = qs.filter(starting_price__lte=val)
                extracted_info["Budget Constraint"] = f"Under {val}"
            except ValueError:
                pass
                
        if not stream:
            from core.embedder import embedder
            results = embedder.search(query, queryset=qs)
            tools = [r["tool"] for r in results]
            serializer = ToolDetailSerializer(tools, many=True)
            intent = {"Search_Method": "Semantic AI Vector Similarity", "Interpreted_Concept": query}
            intent.update(extracted_info)
            return Response({
                "parsed_intent": intent,
                "results": serializer.data
            })

        from django.http import StreamingHttpResponse
        import json
        import time

        def semantic_event_stream():
            from core.embedder import embedder
            intent_payload = {"search_type": "semantic", "method": "Vector Similarity", "query": query}
            intent_payload.update(extracted_info)
            
            yield json.dumps({"type": "intent", "parsed_intent": intent_payload}) + "\n"
            
            results = embedder.search(query, top_k=50, queryset=qs)
            
            for item in results:
                tool = item["tool"]
                tool_data = ToolDetailSerializer(tool).data
                yield json.dumps({"type": "tool", "tool": tool_data}) + "\n"
                
            yield json.dumps({"type": "done"}) + "\n"

        response = StreamingHttpResponse(semantic_event_stream(), content_type="application/x-ndjson")
        response["X-Accel-Buffering"] = "no"  # Disable buffering in Nginx
        return response

    @action(detail=False, methods=["get", "post"], url_path="chat")
    def chat(self, request):
        """
        GET /api/v1/tools/chat/?q=...
        POST /api/v1/tools/chat/ with { "query": "...", "history": [{role, content}] }
        Streams a natural language response using Ollama, supplemented with context from the dataset.
        """
        import json
        
        if request.method == "POST":
            try:
                body = json.loads(request.body)
                query = body.get("query", "").strip()
                history = body.get("history", [])
            except:
                query = request.query_params.get("q", "").strip()
                history = []
        else:
            query = request.query_params.get("q", "").strip()
            history = []
            
        if not query:
            return Response({"error": "Empty query"}, status=400)

        from django.http import StreamingHttpResponse
        
        def chat_stream():
            try:
                # 1. Fetch relevant tools using semantic search for context
                qs = self.get_queryset()
                from core.embedder import embedder
                results = embedder.search(query, top_k=5, queryset=qs)
                
                context_str = ""
                for item in results:
                    t = item["tool"]
                    from core.serializers import ToolDetailSerializer
                    tool_data = ToolDetailSerializer(t).data
                    
                    # Safely handle missing features dict
                    features = tool_data.get('features') or {}
                    pros = ", ".join(features.get('pros', [])[:3])
                    
                    context_str += f"- Name: {tool_data['name']}\n"
                    context_str += f"  Tagline: {tool_data['tagline']}\n"
                    context_str += f"  Price: {tool_data.get('starting_price', 'Unknown')} ({tool_data.get('pricing_model', 'Unknown')})\n"
                    if tool_data.get('description'):
                        context_str += f"  Description: {tool_data['description'][:200]}...\n"
                    if pros:
                        context_str += f"  Pros: {pros}\n"
                    context_str += f"  Link: {tool_data['website_url']}\n\n"
                
                system_prompt = (
                    "You are Erevna AI, a strict and precise B2B software assistant.\n\n"
                    "CRITICAL RULES:\n"
                    "1. You MUST ONLY discuss and recommend the exact tools provided in the 'Database Context' below. Assume no other software exists.\n"
                    "2. NEVER invent, hallucinate, or mention any tools, products, or software not explicitly listed in the Context.\n"
                    "3. For Pricing, Features, and Descriptions, you MUST strictly quote or paraphrase the Context. Do NOT use outside knowledge for facts, numbers, or features.\n"
                    "4. If the user asks for a tool or category not present in the Context, simply state that we do not have it in our database currently.\n\n"
                    f"--- Database Context ---\n{context_str}\n------------------------\n"
                )

                from django.conf import settings
                from google import genai

                # Build conversation history for Gemini
                gemini_contents = []
                for msg in history[-10:]:
                    role = "user" if msg.get("role") == "user" else "model"
                    gemini_contents.append({"role": role, "parts": [{"text": msg.get("content", "")}]})
                gemini_contents.append({"role": "user", "parts": [{"text": query}]})

                client = genai.Client(api_key=settings.GEMINI_API_KEY)
                stream = client.models.generate_content_stream(
                    model="gemini-2.5-flash",
                    contents=gemini_contents,
                    config={
                        "system_instruction": system_prompt,
                        "temperature": 0.7,
                    },
                )

                # Stream text tokens back
                for chunk in stream:
                    if chunk.text:
                        yield json.dumps({"type": "text", "text": chunk.text}) + "\n"
                        
            except Exception as e:
                print(f"Chat stream error: {e}")
                yield json.dumps({"type": "text", "text": "\n[Error: Unable to generate response from AI.]"}) + "\n"
                
            yield json.dumps({"type": "done"}) + "\n"


        response = StreamingHttpResponse(chat_stream(), content_type="application/x-ndjson")
        response["X-Accel-Buffering"] = "no"
        return response


    def _apply_search_filters(self, intent):
        qs = self.get_queryset()

        if intent.get("category"):
            qs = qs.filter(category__slug__icontains=intent["category"])

        company_context = intent.get("company_context") or {}
        target_size = company_context.get("target_size")

        if target_size == "startup":
            qs = qs.filter(features__target_size__icontains="StartUp")
        elif target_size == "mid_market":
            qs = qs.filter(features__target_size__icontains="Mid-Market")
        elif target_size == "enterprise":
            qs = qs.filter(features__target_size__icontains="Enterprise")

        budget = intent.get("budget") or {}
        raw_budget = budget.get("raw_budget_number")
        budget_period = budget.get("budget_period")
        multiplier = budget.get("currency_multiplier")

        if raw_budget is not None:
            try:
                budget_max = float(raw_budget)
                if budget_max < 100:
                    if multiplier == "lakh": budget_max *= 100000
                    elif multiplier == "crore": budget_max *= 10000000
                    elif multiplier == "thousand": budget_max *= 1000

                if budget_period == "annual": monthly_max = budget_max / 12
                else: monthly_max = budget_max

                qs = qs.filter(starting_price__lte=monthly_max)
            except (ValueError, TypeError):
                pass

        # Track which features were requested but had no DB matches
        # (so the frontend can display an honest "no tools with X" warning)
        features = intent.get("features_required") or []
        matched_features = []
        unmatched_features = []
        qs_after_features = qs
        for feat in features:
            temp_qs = qs_after_features.filter(**{f"features__{feat}": True})
            if temp_qs.exists():
                qs_after_features = temp_qs
                matched_features.append(feat)
            else:
                unmatched_features.append(feat)

        # Always use the filtered queryset (even if it narrowed to a small set)
        qs = qs_after_features

        # Write back unmatched features into intent so callers can surface them
        intent["_matched_features"] = matched_features
        intent["_unmatched_features"] = unmatched_features

        features_excluded = intent.get("features_excluded") or []
        for feat in features_excluded:
            from django.db.models import Q
            temp_qs = qs.filter(Q(**{f"features__{feat}__isnull": True}) | Q(**{f"features__{feat}": False}))
            if temp_qs.exists():
                qs = temp_qs

        return qs

    @action(detail=False, methods=["post"], url_path="import")
    def import_tool(self, request):
        """
        POST /api/v1/tools/import/
        Body: { "url": "https://...", "category_slug": "crm" }

        Runs the full AI import pipeline:
          1. Scrapes the URL with Playwright
          2. Extracts structured data with Gemini AI
          3. Saves/updates the Tool in the database
          4. Returns the created/updated Tool JSON

        This is a long-running operation (~10-30 seconds).
        """
        serializer = ToolImportSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        url = serializer.validated_data["url"]
        category_slug = serializer.validated_data["category_slug"]

        try:
            from core.importer import import_tool_from_url
            result = import_tool_from_url(url, category_slug)

            # Return the full tool data
            tool = Tool.objects.get(slug=result["tool_slug"])
            tool_data = ToolDetailSerializer(tool).data

            return Response(
                {
                    "imported": True,
                    "created": result["created"],
                    "tool": tool_data,
                },
                status=status.HTTP_201_CREATED if result["created"] else status.HTTP_200_OK,
            )

        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except RuntimeError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
        except Exception as exc:
            return Response(
                {"error": f"Unexpected import error: {exc}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class ReviewViewSet(viewsets.ModelViewSet):
    """
    Reviews for a specific tool.
    Nested route: /api/v1/tools/{slug}/reviews/
    """

    serializer_class = ReviewSerializer

    def get_queryset(self):
        tool_slug = self.kwargs.get("tool_slug")
        if tool_slug:
            return Review.objects.filter(tool__slug=tool_slug)
        return Review.objects.all()

    def perform_create(self, serializer):
        serializer.save()
        # Recompute and save aggregate rating after a new review
        tool = serializer.instance.tool
        agg = Review.objects.filter(tool=tool).aggregate(avg=Avg("rating"))
        Tool.objects.filter(pk=tool.pk).update(
            rating=round(agg["avg"] or 0, 1),
            review_count=Review.objects.filter(tool=tool).count(),
        )
