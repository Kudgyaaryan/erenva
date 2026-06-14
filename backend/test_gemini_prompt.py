import os
import json
from google import genai
from decouple import AutoConfig

config = AutoConfig(search_path=r'c:\Users\aryan\Desktop\erevna\backend')
api_key = config('GEMINI_API_KEY')

client = genai.Client(api_key=api_key)

system_prompt = """You extract search filters for B2B software from a user query.
Output ONLY valid JSON. No markdown, no explanations.
Categories allowed: crm, hr, project-management, marketing, design, analytics, unknown.

CRITICAL RULES:
1. ONLY include fields explicitly mentioned. Do NOT hallucinate budgets or features.
2. ANY specific capabilities, modules, or tools requested by the user (e.g., "sales forecasting", "api", "mobile app") MUST go into `features_required` as snake_case strings. Fix minor typos automatically.
3. If the user explicitly says they do NOT want a feature (e.g. "without", "doesn't have"), put it in `features_excluded` (snake_case).
4. Separate features from pricing. "lead scoring under 1000" means feature is "lead_scoring" and budget is 1000.
5. ABSOLUTELY NO MATH. Extract raw number and identify period/multiplier separately.
6. Company size: 1-50 = "startup", 51-500 = "mid_market", 501+ = "enterprise"

Output a JSON object with ONLY the fields that are explicitly mentioned. Use this schema:
{
  "search_intent": "1-2 sentence summary of what user wants",
  "category": "one of the allowed categories or null",
  "company_context": {
    "industry": "string or null",
    "target_size": "startup | mid_market | enterprise or null"
  },
  "budget": {
    "currency_extracted": "INR | USD | etc",
    "raw_budget_number": 10,
    "budget_period": "monthly | annual | none",
    "currency_multiplier": "lakh | crore | thousand | none"
  },
  "features_required": ["snake_case_feature_a", "snake_case_feature_b"],
  "features_excluded": ["snake_case_feature_c"],
  "vendors_to_evaluate": ["competitor_name"],
  "compliance_and_security": ["soc_2", "hipaa"]
}"""

query = "crm softwares with sales forcasting"

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=f"{system_prompt}\n\nUser query: {query}",
    config={
        "response_mime_type": "application/json",
        "temperature": 0,
    },
)

print(response.text.strip())
