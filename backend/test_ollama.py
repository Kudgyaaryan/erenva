import ollama
import json

print("🤖 Ollama AI Search Feature Tester (erevna-extractor) 🤖")
print("Type 'exit' or 'quit' to stop.\n")

while True:
    try:
        user_input = input("\nEnter a search query: ")
        
        if user_input.strip().lower() in ['exit', 'quit']:
            break
            
        if not user_input.strip():
            continue
            
        system_prompt = """You extract search filters for B2B software.
Output ONLY valid JSON. No markdown, no explanations.
Categories allowed: crm, hr, project-management, marketing, design, analytics, unknown.

CRITICAL:
1. ONLY include fields explicitly mentioned. Do NOT hallucinate budgets or features.
2. If the user asks for a feature, put it in `features_required`.
3. If the user explicitly says they do NOT want a feature (e.g. "without", "doesn't have"), put it in `features_excluded`.

Example:
{
  "category": "crm",
  "features_required": ["sales_forecasting"],
  "features_excluded": ["email_marketing"]
}"""
        
        response = ollama.chat(model='llama3.2', format='json', messages=[
            {'role': 'system', 'content': system_prompt},
            {'role': 'user', 'content': user_input}
        ])
        
        content = response['message']['content'].strip()
        
        print("\n✅ Raw output from Ollama:")
        print("-" * 40)
        print(content)
        print("-" * 40)
        
        try:
            parsed = json.loads(content)
            print("\n✅ Parsed JSON Object:")
            print(json.dumps(parsed, indent=2))
        except json.JSONDecodeError:
            print("\n❌ Failed to parse output as JSON.")
            
    except KeyboardInterrupt:
        break
    except Exception as e:
        print(f"\n❌ Error connecting to Ollama: {e}")

print("\nGoodbye!")
