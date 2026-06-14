"""Set up HR software feature schema to match CRM structure."""
import os, django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'erevna_project.settings')
django.setup()

from core.models import Category

hr, _ = Category.objects.get_or_create(
    slug='hr-software',
    defaults={
        'name': 'HR Software',
        'icon': '👥',
        'description': 'Human Resources Management Software',
        'color': '#E74C3C'
    }
)

hr.feature_schema = {
    'fields': [
        # Pricing
        {'key': 'free_tier',           'label': 'Free Tier Available',          'type': 'boolean'},
        {'key': 'starting_price_user', 'label': 'Starting Price (per user/mo)', 'type': 'number'},
        {'key': 'free_trial_days',     'label': 'Free Trial (days)',             'type': 'number'},

        # Core HR Features
        {'key': 'payroll',             'label': 'Payroll Management',            'type': 'boolean'},
        {'key': 'recruiting',          'label': 'Recruiting & Hiring',           'type': 'boolean'},
        {'key': 'onboarding',          'label': 'Employee Onboarding',           'type': 'boolean'},
        {'key': 'performance_reviews', 'label': 'Performance Reviews',           'type': 'boolean'},
        {'key': 'time_tracking',       'label': 'Time & Attendance Tracking',    'type': 'boolean'},
        {'key': 'leave_management',    'label': 'Leave/PTO Management',          'type': 'boolean'},
        {'key': 'benefits_admin',      'label': 'Benefits Administration',       'type': 'boolean'},
        {'key': 'learning_training',   'label': 'Learning & Training',           'type': 'boolean'},
        {'key': 'employee_directory',  'label': 'Employee Directory',            'type': 'boolean'},
        {'key': 'document_management', 'label': 'Document Management',           'type': 'boolean'},
        {'key': 'compliance_tools',    'label': 'Compliance Tools',              'type': 'boolean'},
        {'key': 'mobile_app',          'label': 'Mobile App',                    'type': 'boolean'},
        {'key': 'api_access',          'label': 'API Access',                    'type': 'boolean'},
        {'key': 'custom_reports',      'label': 'Custom Reports',                'type': 'boolean'},

        # Fit
        {'key': 'target_size',         'label': 'Best For',                     'type': 'string'},
        {'key': 'integrations',        'label': 'Key Integrations',             'type': 'list'},

        # Ratings
        {'key': 'ease_of_use',         'label': 'Ease of Use (out of 5)',       'type': 'number'},
        {'key': 'customer_support',    'label': 'Customer Support (out of 5)',  'type': 'number'},
        {'key': 'value_for_money',     'label': 'Value for Money (out of 5)',   'type': 'number'},

        # Review sentiment
        {'key': 'pros',                'label': 'Pros',                         'type': 'list'},
        {'key': 'cons',                'label': 'Cons',                         'type': 'list'},
    ]
}
hr.save()
print(f"HR Software schema created with {len(hr.feature_schema['fields'])} fields:")
for f in hr.feature_schema['fields']:
    print(f"  {f['key']:<30} ({f['type']})")
