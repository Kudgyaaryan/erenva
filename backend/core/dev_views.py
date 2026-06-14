from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from core.models import DummySiteContent, Tool, SoftwareVerification, SoftwareSnapshot
from core.verification.services import (
    scrape_software_page,
    generate_content_hash,
    compare_hashes,
    save_snapshot,
    analyze_changes_with_ollama
)

def get_dummy_site(request):
    """
    Renders the HTML content for the dummy site.
    This is the endpoint the scraper will visit.
    """
    obj = DummySiteContent.load()
    response = HttpResponse(obj.content)
    response['Cache-Control'] = 'no-cache, no-store, must-revalidate'
    response['Pragma'] = 'no-cache'
    response['Expires'] = '0'
    return response

@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def manage_dummy_site(request):
    """
    API to get or update the dummy site content.
    """
    obj = DummySiteContent.load()
    if request.method == 'POST':
        content = request.data.get('content', '')
        obj.content = content
        obj.save()
        return Response({'status': 'updated', 'content': obj.content})
    
    return Response({'content': obj.content})


@api_view(['POST'])
@permission_classes([AllowAny])
def force_verification(request):
    """
    Forces the verification pipeline to run for the dummy tool.
    Creates a dummy tool if it doesn't exist.
    """
    from django.urls import reverse
    from core.models import Category
    
    dummy_url = request.build_absolute_uri(reverse('dummy-site-html'))
    
    # Get or create CRM category for the dummy tool
    crm_category, _ = Category.objects.get_or_create(
        slug="crm",
        defaults={"name": "CRM", "feature_schema": {
            "fields": [
                {"key": "pipeline_stages", "label": "Pipeline Stages", "type": "number"},
                {"key": "email_integration", "label": "Email Integration", "type": "boolean"},
                {"key": "mobile_app", "label": "Mobile App", "type": "boolean"}
            ]
        }}
    )
    
    tool, created = Tool.objects.get_or_create(
        name="Dummy Test CRM",
        defaults={
            'website_url': dummy_url,
            'description': 'A dummy CRM tool for testing the verification pipeline.',
            'category': crm_category,
            'pricing_model': 'paid',
            'starting_price': 49.00,
            'features': {
                'pipeline_stages': 5,
                'email_integration': True,
                'mobile_app': True
            }
        }
    )
    
    # Update URL and features if they changed
    if tool.website_url != dummy_url or tool.category != crm_category:
        tool.website_url = dummy_url
        tool.category = crm_category
        tool.features = {
            'pipeline_stages': 5,
            'email_integration': True,
            'mobile_app': True
        }
        tool.starting_price = 49.00
        tool.save()
        
    verification, _ = SoftwareVerification.objects.get_or_create(
        tool=tool,
        defaults={'status': 'pending', 'content_hash': ''}
    )
    
    now = timezone.now()
    log = []
    
    try:
        # Step 1: Scrape
        page_content = scrape_software_page(tool.website_url)
        if not page_content:
            raise Exception("Failed to scrape dummy site content.")
            
        new_hash = generate_content_hash(page_content)
        old_hash = verification.content_hash
        has_changed = compare_hashes(old_hash, new_hash)
        
        if not has_changed:
            verification.last_checked_at = now
            verification.status = 'verified'
            verification.save()
            log.append("Verified. No changes detected.")
        else:
            log.append("Content changed. Analyzing with Ollama...")
            previous_snapshot = SoftwareSnapshot.objects.filter(tool=tool).order_by('-checked_at').first()
            old_content = previous_snapshot.page_content if previous_snapshot else ""
            
            if not old_content:
                log.append("First scrape. No previous content. Saving snapshot.")
                save_snapshot(tool, page_content, new_hash)
                verification.content_hash = new_hash
                verification.last_checked_at = now
                verification.status = 'verified'
                verification.save()
            else:
                ollama_result = analyze_changes_with_ollama(old_content, page_content)
                save_snapshot(tool, page_content, new_hash, extracted_data=ollama_result)
                
                verification.content_hash = new_hash
                verification.last_checked_at = now
                
                has_meaningful_change = (
                    ollama_result.get('meaningful_change') or
                    len(ollama_result.get('price_changes', [])) > 0 or
                    len(ollama_result.get('added_features', [])) > 0 or
                    len(ollama_result.get('removed_features', [])) > 0
                )
                
                if has_meaningful_change:
                    verification.last_changed_at = now
                    verification.change_count += 1
                    verification.status = 'changed'
                    log.append(f"Meaningful change detected: {ollama_result.get('summary', 'Price or features updated.')}")
                else:
                    verification.status = 'verified'
                    log.append("Only trivial changes detected.")
                    
                verification.save()
                
        return Response({
            'status': 'success',
            'log': '\n'.join(log),
            'verification_status': verification.status,
            'old_hash': old_hash,
            'new_hash': new_hash
        })
        
    except Exception as e:
        verification.status = 'error'
        verification.save()
        return Response({'status': 'error', 'log': str(e)}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_verification_logs(request):
    """
    Returns the verification record and snapshot history for the dummy tool.
    """
    tool = Tool.objects.filter(name="Dummy Test CRM").first()
    if not tool:
        return Response({'verification': None, 'snapshots': []})
        
    verification = SoftwareVerification.objects.filter(tool=tool).first()
    snapshots = SoftwareSnapshot.objects.filter(tool=tool).order_by('-checked_at')
    
    ver_data = {
        'status': verification.status,
        'last_checked_at': verification.last_checked_at,
        'last_changed_at': verification.last_changed_at,
        'change_count': verification.change_count,
        'content_hash': verification.content_hash
    } if verification else None
    
    snap_data = [{
        'id': s.id,
        'checked_at': s.checked_at,
        'content_hash': s.content_hash,
        'extracted_data': s.extracted_data
    } for s in snapshots]
    
    return Response({
        'verification': ver_data,
        'snapshots': snap_data
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def authorize_update(request):
    """
    Applies the extracted changes from the latest snapshot to the actual Tool model
    using AI to merge the data.
    """
    tool = Tool.objects.filter(name="Dummy Test CRM").first()
    if not tool:
        return Response({'status': 'error', 'message': 'Tool not found'}, status=404)
        
    snapshot = SoftwareSnapshot.objects.filter(tool=tool).order_by('-checked_at').first()
    if not snapshot or not snapshot.extracted_data:
        return Response({'status': 'error', 'message': 'No changes to authorize'}, status=400)

    from django.conf import settings
    from google import genai
    import json

    system_prompt = """
    You are an AI that updates database schemas.
    You will be given the CURRENT state of a software tool (features and price), the CURRENT category feature schema, and a list of CHANGES detected.
    Your job is to apply the changes to the current state.
    CRITICAL: You MUST output the FULL, exhaustive 'features' dictionary containing all existing features plus the updates. Do not just output the diff.
    CRITICAL: You MUST explicitly update the "starting_price" field to the new numeric value if any price changes are mentioned in the CHANGES list.
    CRITICAL: You MUST output the FULL list of 'schema_fields', appending any newly detected features to the existing schema list. Do not just output the new fields.
    
    Output ONLY valid JSON matching this exact structure:
    {
      "starting_price": 12.0,
      "features": { ... },
      "schema_fields": [
         {"key": "...", "label": "...", "type": "boolean|number|string"}
      ]
    }
    No markdown, no explanations.
    """

    current_state = {
        'starting_price': float(tool.starting_price) if tool.starting_price else None,
        'features': tool.features
    }

    current_schema = tool.category.feature_schema.get('fields', []) if tool.category else []

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=(
            f"{system_prompt}\n\n"
            f"CURRENT SCHEMA FIELDS:\n{json.dumps(current_schema)}\n\n"
            f"CURRENT TOOL STATE:\n{json.dumps(current_state)}\n\n"
            f"CHANGES DETECTED:\n{json.dumps(snapshot.extracted_data)}\n\n"
            f"Return the exact updated JSON."
        ),
        config={
            "response_mime_type": "application/json",
            "temperature": 0,
        },
    )

    try:
        content = response.text.strip()
        new_state = json.loads(content)
        
        print("--- AI MERGE OUTPUT ---")
        print(json.dumps(new_state, indent=2))
        
        if 'starting_price' in new_state and new_state['starting_price'] is not None:
            try:
                import re
                clean_price = str(new_state['starting_price'])
                clean_price = re.sub(r'[^\d.]', '', clean_price)
                if clean_price:
                    tool.starting_price = float(clean_price)
            except ValueError:
                pass
        
        if 'features' in new_state:
            tool.features = new_state['features']
        tool.save()
            
        if 'schema_fields' in new_state and tool.category:
            tool.category.feature_schema['fields'] = new_state['schema_fields']
            tool.category.save()
        
        verification = SoftwareVerification.objects.filter(tool=tool).first()
        if verification:
            verification.status = 'verified'
            verification.save()
            
        return Response({'status': 'success', 'new_state': new_state})

    except Exception as e:
        return Response({'status': 'error', 'message': f"Failed to parse AI output: {str(e)}"}, status=500)




@api_view(['POST'])
@permission_classes([AllowAny])
def extract_raw_features(request):
    """
    POST /api/v1/dev/extract-features/
    Extracts a raw list of features from a given URL using Gemini AI.
    """
    url = request.data.get('url')
    if not url:
        return Response({'error': 'URL is required'}, status=400)

    from core.importer import fetch_page_content
    from google import genai
    from django.conf import settings
    import json

    try:

        page_text, _ = fetch_page_content(url, timeout_ms=30000)
        
        prompt = '''You are an expert B2B SaaS software analyst. Your task is to read raw website text and extract the product name, pricing details, and a clean, normalized list of core software features and capabilities.

CRITICAL RULES for extraction:
1. FORMAT: Every feature must be a concise, 1-to-4 word noun phrase (e.g., "Role-Based Access", "Automated Workflows", "AI Lead Scoring").
2. NORMALIZE: Strip away all marketing adjectives and action verbs. If the text says "Streamline screening to review more applicants in less time", extract ONLY "Applicant Screening". 
3. IGNORE NOISE: Completely ignore CTAs ("Get Started", "Demo"), navigation links ("About Us", "Sign In"), and blog content ("Read the Report"). Price info should be extracted to the "price" field.

EXAMPLES:
Text: "Acme HR Software. Start your free 14-day trial! Starts at $10/mo. Demo our amazing AI-powered lead scoring. Join thousands of companies using our drag-and-drop workflow builder."
{"name": "Acme HR Software", "price": "Free 14-day trial, Starts at $10/mo", "features": ["AI Lead Scoring", "Workflow Builder"]}

Text: "Simplify offers and onboarding for hassle-free hiring. Make your 1:1s count with templates for insightful, impactful meetings."
{"name": null, "price": null, "features": ["Offer Management", "Employee Onboarding", "1:1 Meeting Templates"]}

Extract the data from the following PAGE CONTENT. Output ONLY valid JSON.

Return ONLY this structure:
{
  "name": "Product Name",
  "price": "Pricing details",
  "features": ["Feature 1", "Feature 2"]
}'''

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        import time
        response = None

        for attempt in range(4):
            try:
                response = client.models.generate_content(
                    model="gemini-2.5-flash",
                    contents=f"{prompt}\n\nPAGE CONTENT:\n{page_text[:30000]}",
                    config={
                        "response_mime_type": "application/json",
                        "temperature": 0.1,
                    },
                )
                break
            except Exception as exc:
                err_str = str(exc)
                if ('429' in err_str or '503' in err_str) and attempt < 3:
                    time.sleep((2 ** attempt) + 1)
                    continue
                raise
        
        raw = response.text.strip()
        features = json.loads(raw)
        if not isinstance(features, dict):
            features = {"extracted_data": features}
                
        return Response({
            'status': 'success', 
            'features': features,
            'debug': {
                'raw_prompt': prompt,
                'raw_page_text': page_text[:30000]
            }
        })
    except Exception as e:
        import traceback
        return Response({'error': str(e), 'trace': traceback.format_exc()}, status=500)

@api_view(['POST'])
@permission_classes([AllowAny])
def save_extracted_tool(request):
    """
    POST /api/v1/dev/save-extracted-tool/
    Saves a raw extracted tool to the database.
    """
    from core.models import Tool, Category
    from django.utils.text import slugify
    
    data = request.data
    url = data.get('url')
    name = data.get('name')
    price = data.get('price')
    features = data.get('features', [])
    category_slug = data.get('category_slug', 'ai-extracted')
    
    if not url or not name:
        return Response({'error': 'URL and Name are required'}, status=400)
        
    category = Category.objects.filter(slug=category_slug).first()
    if not category:
        category, _ = Category.objects.get_or_create(
            slug=category_slug,
            defaults={"name": category_slug.replace('-', ' ').title(), "feature_schema": {"fields": []}}
        )
    
    feature_dict = {}
    if isinstance(features, list):
        for f in features:
            feature_dict[f] = True
    elif isinstance(features, dict):
        feature_dict = features
        
    slug = slugify(name)
    
    tool, created = Tool.objects.update_or_create(
        slug=slug,
        defaults={
            "name": name,
            "website_url": url,
            "category": category,
            "pricing_model": "contact_sales",
            "features": feature_dict,
            "description": f"Extracted Pricing: {price}" if price else ""
        }
    )
    
    return Response({'status': 'success', 'tool_slug': tool.slug, 'created': created})
