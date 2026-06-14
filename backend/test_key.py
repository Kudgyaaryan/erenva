import os
from google import genai
from decouple import AutoConfig

config = AutoConfig(search_path=r'c:\Users\aryan\Desktop\erevna\backend')
api_key = config('GEMINI_API_KEY')
print(f"Testing key: {api_key[:10]}...")

try:
    client = genai.Client(api_key=api_key)
    response = client.models.generate_content(
        model='gemini-2.5-flash',
        contents='say hello',
    )
    print("Success! Response:", response.text)
except Exception as e:
    print("Error:", str(e))
