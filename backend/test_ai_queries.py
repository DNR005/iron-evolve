import os
import sys
import re
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from apps.chatbot.rag import generate_forge_ai_response
from apps.training.generator import generate_personalized_workout_plan
from apps.nutrition.calculator import generate_personalized_meal_plan

User = get_user_model()
user = User.objects.first()
if not user:
    user = User.objects.create_user(username="test_coach_user", password="TestPassword123!")

# Ensure plan & nutrition exist
generate_personalized_workout_plan(user, split_type='ppl', week_number=1)
generate_personalized_meal_plan(user)

queries = [
    "Which workout should I do now?",
    "How many sets should I do for bench press today?",
    "What is my daily protein target?",
    "What should I do if my shoulders feel tight during overhead press?",
    "Can I workout tomorrow if today was a heavy workout?",
    "How do I perform skull crushers with proper form?",
    "What was my recent personal record?",
    "What do I do if I missed yesterday's workout?",
    "How much water should I drink during my training session?",
    "Explain progressive overload for my squats."
]

print("=" * 70)
print("   TESTING OLLAMA AI DIRECT GENERATION & FORMATTING (0 STARS/SYMBOLS)")
print("=" * 70)

all_passed = True
for idx, q in enumerate(queries, 1):
    res = generate_forge_ai_response(user, q)
    reply = res.get('response', '')
    model = res.get('model_used', '')
    
    # Validation checks
    has_stars = '*' in reply
    has_think_tags = '<think>' in reply or '</think>' in reply
    has_shouting_header = bool(re.match(r'^[A-Z0-9\s–—\-\?!:,\'"]{8,}\n', reply)) and any(kw in reply for kw in ['HURT', 'EXHAUSTED', 'ALERT', 'HEA'])
    is_empty = len(reply.strip()) == 0

    passed = not has_stars and not has_think_tags and not has_shouting_header and not is_empty
    if not passed:
        all_passed = False

    status_str = "[PASS]" if passed else "[FAIL]"
    print(f"\nQUERY {idx}: \"{q}\" -> {status_str} (Model: {model})")
    print(f"REPLY:\n{reply}\n")
    print("-" * 70)

assert all_passed, "Some AI responses contained formatting defects (stars, think tags, or shout headers)!"
print("\n[ALL 10 QUERIES PASSED]: Ollama direct inference is clean, professional, and 100% compliant.")
