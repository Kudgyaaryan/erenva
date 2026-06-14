import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'erevna_project.settings')
django.setup()
from core.models import Tool, Category

crm = Category.objects.get(slug='crm')
fields = crm.feature_schema['fields']

h = Tool.objects.get(slug='hubspot-crm')
s = Tool.objects.get(slug='salesforce-crm')

print(f"{'FIELD':<30} {'HUBSPOT CRM':<35} {'SALESFORCE':<35}")
print('-' * 100)
for f in fields:
    key   = f['key']
    label = f['label']
    v1 = h.features.get(key, 'N/A')
    v2 = s.features.get(key, 'N/A')
    print(f"{label:<30} {str(v1):<35} {str(v2):<35}")

print()
print("Overall:")
print(f"  Rating:       HubSpot={h.rating}    Salesforce={s.rating}")
print(f"  Review count: HubSpot={h.review_count}  Salesforce={s.review_count}")
print(f"  Price/mo:     HubSpot=${h.starting_price}   Salesforce=${s.starting_price}")
print(f"  Pricing model:HubSpot={h.pricing_model}  Salesforce={s.pricing_model}")
