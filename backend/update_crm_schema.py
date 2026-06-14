"""One-off script to update the CRM feature_schema masterlist."""
import os, django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'erevna_project.settings')
django.setup()

from core.models import Category

crm = Category.objects.get(slug='crm')
crm.feature_schema = {
    'fields': [
        # Pricing
        {'key': 'free_tier',           'label': 'Free Tier Available',          'type': 'boolean'},
        {'key': 'starting_price_user', 'label': 'Starting Price (per user/mo)', 'type': 'number'},
        {'key': 'free_trial_days',     'label': 'Free Trial (days)',             'type': 'number'},

        # Core CRM Features
        {'key': 'pipeline_stages',     'label': 'Pipeline Stages',              'type': 'number'},
        {'key': 'contact_management',  'label': 'Contact Management',           'type': 'boolean'},
        {'key': 'email_integration',   'label': 'Email Integration',            'type': 'boolean'},
        {'key': 'email_tracking',      'label': 'Email Tracking',               'type': 'boolean'},
        {'key': 'sales_forecasting',   'label': 'Sales Forecasting',            'type': 'boolean'},
        {'key': 'workflow_automation', 'label': 'Workflow Automation',          'type': 'boolean'},
        {'key': 'lead_scoring',        'label': 'Lead Scoring',                 'type': 'boolean'},
        {'key': 'mobile_app',          'label': 'Mobile App',                   'type': 'boolean'},
        {'key': 'api_access',          'label': 'API Access',                   'type': 'boolean'},
        {'key': 'custom_reports',      'label': 'Custom Reports',               'type': 'boolean'},
        {'key': 'ai_features',         'label': 'AI / Smart Features',          'type': 'boolean'},

        # Fit
        {'key': 'target_size',         'label': 'Best For',                     'type': 'string'},
        {'key': 'integrations',        'label': 'Key Integrations',             'type': 'list'},

        # Ratings (extracted from Capterra/G2 pages)
        {'key': 'ease_of_use',         'label': 'Ease of Use (out of 5)',       'type': 'number'},
        {'key': 'customer_support',    'label': 'Customer Support (out of 5)',  'type': 'number'},
        {'key': 'value_for_money',     'label': 'Value for Money (out of 5)',   'type': 'number'},

        # AI-summarised review sentiment
        {'key': 'pros',                'label': 'Pros',                         'type': 'list'},
        {'key': 'cons',                'label': 'Cons',                         'type': 'list'},
    ]
}
crm.save()
print(f"CRM masterlist updated with {len(crm.feature_schema['fields'])} fields:")
for f in crm.feature_schema['fields']:
    print(f"  {f['key']:<30} ({f['type']})")
