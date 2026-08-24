import os
from google import genai

api_key = "AIzaSyDWzKJ3nZROKgpwQ2FTmdiUWYdWWmVPvwI"
try:
    client = genai.Client(api_key=api_key)
    print("Testando gemini-flash-lite-latest...")
    response = client.models.generate_content(
        model='gemini-flash-lite-latest',
        contents='Hello! What is your name?',
    )
    print("Response text (gemini-flash-lite-latest):", response.text)
except Exception as e:
    print("Error with gemini-flash-lite-latest:", e)
