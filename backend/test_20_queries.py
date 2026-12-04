import os
import sys
import json
import time
import requests

OLLAMA_URL = "http://localhost:11434/api/chat"
MODEL = "qwen3:1.7b"

SYSTEM_PROMPT = """You are the Head Gym Trainer inside IRON FORGE.
Respond immediately and directly as the coach. Do not generate internal thinking blocks.
You speak like an elite, knowledgeable, direct, motivating strength & hypertrophy coach.
Minimal words, bold statements, highly practical advice. No fluff.

=== ATHLETE PROFILE & BIOMETRICS ===
Age: 25, Height: 178cm, Weight: 78kg, Sex: male, Activity: moderate, Goal: Hypertrophy
Nutrition Targets: Diet: non_vegetarian, Target Calories: 2500 kcal, Protein: 165g, Carbs: 270g, Fats: 70g

=== AUTHORITATIVE WORKOUT DATABASE TRUTH ===
Active Split: Push / Pull / Legs (Week 2)
Today's Scheduled Day: Day 1 — Push Day A (Focus: Chest, Shoulders, Triceps)
Today's Exercises: Barbell Bench Press, Overhead Barbell Press, Incline Dumbbell Press, Dumbbell Lateral Raise, Skull Crushers
Live Session Status: Active session in progress. 4 sets logged. Today's Lifted Volume: 1,840 kg.
Tomorrow's Scheduled Day: Day 2 — Pull Day A (Focus: Back & Biceps)
Weekly Consistency: 3 sessions completed this week (Weekly Volume: 8,450 kg)
Recent Personal Records: Bench Press (95kg x 6), Barbell Squat (130kg x 5)
Missed Workouts Status: No missed workouts currently.
"""

QUERIES = [
    "Which workout should I do now?",
    "How is my workout going?",
    "What about tomorrow's workout?",
    "How much volume have I lifted today?",
    "What if I miss one day?",
    "How can I increase my bench press?",
    "My biceps are not growing, what should I change?",
    "Should I do cardio before or after lifting?",
    "How many grams of protein should I eat per day?",
    "My lower back hurts after deadlifts, check my form cues.",
    "Can I train shoulders and legs on the same day?",
    "What is progressive overload and how do I apply it?",
    "Should I train to failure on every set?",
    "What should I eat 1 hour before my workout?",
    "How long should I rest between heavy compound sets?",
    "Is creatine safe and when should I take it?",
    "How do I break through a plateau on squats?",
    "Why are skull crushers hurting my elbows?",
    "What's the difference between RDL and conventional deadlift?",
    "How do I cut fat without losing my muscle mass?"
]

def clean_tags(text):
    if not text:
        return ""
    if "</think>" in text:
        text = text.split("</think>", 1)[-1]
    return text.replace("<think>", "").replace("</think>", "").strip()

def run_query(idx, q):
    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": q}
        ],
        "stream": False,
        "options": {
            "num_ctx": 2048,
            "num_predict": 350,
            "temperature": 0.6,
            "top_p": 0.9
        }
    }
    t0 = time.time()
    try:
        resp = requests.post(OLLAMA_URL, json=payload, timeout=40)
        dt = time.time() - t0
        if resp.status_code == 200:
            content = resp.json().get("message", {}).get("content", "")
            cleaned = clean_tags(content)
            return {"query": q, "response": cleaned, "time": round(dt, 2), "status": "ok"}
        else:
            return {"query": q, "response": f"HTTP {resp.status_code}", "time": round(dt, 2), "status": "error"}
    except Exception as e:
        return {"query": q, "response": str(e), "time": round(time.time() - t0, 2), "status": "error"}

def main():
    print("=== Testing 20 Queries on Local Ollama Qwen 3 1.7B ===")
    results = []
    for i, q in enumerate(QUERIES, 1):
        print(f"[{i:02d}/20] Query: '{q}'...", end=" ", flush=True)
        res = run_query(i, q)
        print(f"Done ({res['time']}s)")
        results.append(res)
    
    with open("ollama_20_results.json", "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2, ensure_ascii=False)
    print("All 20 queries completed! Saved to ollama_20_results.json")

if __name__ == "__main__":
    main()
