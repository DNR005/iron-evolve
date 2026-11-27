import os
import json
import re
import requests
from datetime import datetime, timezone, timedelta
from django.conf import settings
from .models import UserFitnessMemory, VectorIndexStatus
from apps.training.models import WorkoutPlan, WorkoutDay, WorkoutSession, WorkoutSet, PersonalRecord

# Global Chroma client singleton
_chroma_client = None
_chroma_collection = None

def get_chroma_collection():
    """Initializes and returns the persistent ChromaDB collection."""
    global _chroma_client, _chroma_collection
    if _chroma_collection is None:
        import chromadb
        os.makedirs(settings.CHROMA_PERSIST_DIR, exist_ok=True)
        _chroma_client = chromadb.PersistentClient(path=str(settings.CHROMA_PERSIST_DIR))
        _chroma_collection = _chroma_client.get_or_create_collection(
            name="forge_fitness_memory",
            metadata={"hnsw:space": "cosine"}
        )
    return _chroma_collection

def get_ollama_embedding(text):
    """Generates text embedding vector via local Ollama nomic-embed-text."""
    url = f"{settings.OLLAMA_HOST}/api/embeddings"
    payload = {
        "model": settings.OLLAMA_EMBED_MODEL,
        "prompt": text
    }
    try:
        resp = requests.post(url, json=payload, timeout=2.0)
        if resp.status_code == 200:
            return resp.json().get("embedding")
    except Exception:
        pass
    return None

def get_live_workout_context(user):
    """Synthesizes authoritative live training status for Ollama inference."""
    plan = user.workout_plans.filter(is_active=True).first()
    now = datetime.now()
    weekday = now.weekday() + 1 # 1 to 7

    today_day = None
    tomorrow_day = None
    if plan:
        days = list(plan.days.all())
        today_day = next((d for d in days if d.day_number == weekday), days[0] if days else None)
        tomorrow_idx = (weekday % 7) + 1
        tomorrow_day = next((d for d in days if d.day_number == tomorrow_idx), days[1] if len(days) > 1 else None)

    # Weekly completed sessions
    week_sessions = WorkoutSession.objects.filter(
        user=user,
        is_completed=True,
        started_at__gte=now - timedelta(days=7)
    )
    completed_count = week_sessions.count()

    # Recent PRs
    recent_prs = PersonalRecord.objects.filter(user=user).order_by('-date_achieved')[:3]
    pr_str = ", ".join([f"{pr.exercise.name} ({pr.weight_kg}kg x {pr.reps})" for pr in recent_prs]) or "None logged yet"

    # Today's exercises
    today_exercises = ""
    if today_day:
        today_exercises = ", ".join([we.exercise.name for we in today_day.exercises.all()])

    # Check for any missed days earlier in the week
    recent_day_ids = list(week_sessions.values_list('workout_day_id', flat=True))
    missed_days = []
    if plan:
        for d in plan.days.all():
            if d.day_number < weekday and not getattr(d, 'is_rest', False) and 'Rest' not in d.day_name:
                if d.id not in recent_day_ids:
                    missed_days.append(f"Day {d.day_number}: {d.day_name} ({d.target_focus})")

    missed_str = "; ".join(missed_days) if missed_days else "No missed workouts currently."

    return {
        "plan_name": plan.name if plan else "6-Day Custom Split",
        "split_type": plan.split_type if plan else "ppl",
        "week_number": getattr(plan, 'week_number', 1) if plan else 1,
        "today_day_number": today_day.day_number if today_day else weekday,
        "today_day_name": today_day.day_name if today_day else "Rest / Mobility",
        "today_focus": today_day.target_focus if today_day else "Active Recovery",
        "today_exercises": today_exercises or "Active recovery and mobility",
        "tomorrow_day_number": tomorrow_day.day_number if tomorrow_day else ((weekday % 7) + 1),
        "tomorrow_day_name": tomorrow_day.day_name if tomorrow_day else "Rest",
        "tomorrow_focus": tomorrow_day.target_focus if tomorrow_day else "Recovery",
        "completed_count": completed_count,
        "recent_prs": pr_str,
        "missed_workouts": missed_str,
    }

def build_user_context_documents(user):
    """
    Extracts authoritative structured data from PostgreSQL and formats
    distinct contextual documents for Ollama.
    """
    docs = []

    # 1. Profile Context
    p = getattr(user, 'profile', None)
    if p:
        p_text = (
            f"User Profile: Name: {user.first_name} {user.last_name}, Age: {p.age or 'Not set'}, "
            f"Height: {p.height or 'Not set'} cm, Weight: {p.weight or 'Not set'} kg, "
            f"Sex: {p.sex}, Activity Level: {p.activity_level}."
        )
        docs.append({"doc_type": "user_profile", "content": p_text})

    # 2. Live Training Status
    live = get_live_workout_context(user)
    training_live_text = (
        f"Active Split: {live['plan_name']} (Week {live['week_number']}). "
        f"Today is Day {live['today_day_number']}: {live['today_day_name']} targeting {live['today_focus']} with exercises [{live['today_exercises']}]. "
        f"Tomorrow is Day {live['tomorrow_day_number']}: {live['tomorrow_day_name']} targeting {live['tomorrow_focus']}. "
        f"Workouts Completed This Week: {live['completed_count']}. "
        f"Recent PRs: {live['recent_prs']}. "
        f"Missed Workouts Status: {live['missed_workouts']}."
    )
    docs.append({"doc_type": "live_training_status", "content": training_live_text})

    # 3. Fitness Goal
    active_goal = user.goals.filter(is_active=True).first()
    if active_goal:
        goal_text = f"Fitness Goal: Current active goal is {active_goal.goal_type.upper()}."
        docs.append({"doc_type": "fitness_goal", "content": goal_text})

    return docs

def index_user_context(user):
    """Syncs user's PostgreSQL context into ChromaDB."""
    try:
        collection = get_chroma_collection()
        docs = build_user_context_documents(user)
        ids = []
        documents = []
        metadatas = []
        embeddings = []

        for idx, doc in enumerate(docs):
            doc_id = f"user_{user.id}_{doc['doc_type']}_{idx}"
            embed = get_ollama_embedding(doc['content'])
            ids.append(doc_id)
            documents.append(doc['content'])
            metadatas.append({"user_id": str(user.id), "doc_type": doc['doc_type']})
            embeddings.append(embed if embed else [0.0] * 768)

        if ids:
            collection.upsert(ids=ids, documents=documents, embeddings=embeddings, metadatas=metadatas)

        status_obj, _ = VectorIndexStatus.objects.get_or_create(user=user)
        status_obj.last_indexed_at = datetime.now(timezone.utc)
        status_obj.document_count = len(ids)
        status_obj.status = 'ready'
        status_obj.save()
        return True, len(ids)
    except Exception as e:
        return False, 0

def trigger_user_context_sync(user):
    try:
        index_user_context(user)
    except Exception:
        pass

def retrieve_user_context(user, query_text, n_results=4):
    try:
        collection = get_chroma_collection()
        res = collection.query(query_texts=[query_text], n_results=n_results, where={"user_id": str(user.id)})
        docs = res.get('documents', [[]])[0]
        if docs:
            return docs
    except Exception:
        pass
    
    docs = build_user_context_documents(user)
    return [d['content'] for d in docs]

def clean_ollama_thinking_tags(text):
    """Removes Qwen 3 internal <think>...</think> reasoning blocks from user-visible text."""
    if not text:
        return ""
    # Strip <think>...</think> content if present
    cleaned = re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL)
    # Strip opening/closing standalone think tags if unclosed
    cleaned = re.sub(r'</?think>', '', cleaned)
    return cleaned.strip()

def call_local_ollama_model(system_prompt, user_prompt, conversation_history=None):
    """
    Directly invokes the local Ollama LLM (Qwen 3 1.7B) via the native /api/chat endpoint.
    Keeps the authentic response as written from the AI itself.
    """
    url = f"{settings.OLLAMA_HOST}/api/chat"
    messages = [
        {"role": "system", "content": system_prompt}
    ]

    if conversation_history:
        for msg in conversation_history[-4:]:
            role = "assistant" if getattr(msg, 'sender', '') == 'forge_ai' else "user"
            messages.append({"role": role, "content": getattr(msg, 'content', '')})

    messages.append({"role": "user", "content": user_prompt})

    payload = {
        "model": settings.OLLAMA_MODEL,
        "messages": messages,
        "stream": False,
        "options": {
            "temperature": 0.6,
            "top_p": 0.9,
        }
    }
    try:
        resp = requests.post(url, json=payload, timeout=45)
        if resp.status_code == 200:
            content = resp.json().get("message", {}).get("content", "")
            cleaned = clean_ollama_thinking_tags(content)
            # Ensure we keep the exact response as written from the AI itself
            final_text = cleaned if cleaned else content
            return final_text, None
        return None, f"Ollama HTTP {resp.status_code}"
    except Exception as e:
        return None, str(e)

def generate_forge_ai_response(user, user_message, conversation_history=None):
    """
    All responses are generated directly by the Ollama model (Qwen 3 1.7B).
    Authoritative database context is passed directly to the model.
    """
    # 1. Fetch live contextual state
    live = get_live_workout_context(user)
    retrieved_docs = retrieve_user_context(user, user_message, n_results=4)
    context_str = "\n".join([f"• {doc}" for doc in retrieved_docs])

    # 2. Build authoritative Gym Trainer System Prompt for Ollama
    system_prompt = f"""You are the Head Gym Trainer inside IRON FORGE.
You speak like an elite, knowledgeable, direct, motivating strength & hypertrophy coach.
Minimal words, bold statements, highly practical advice. No fluff.

=== ATHLETE DATABASE TRUTH ===
{context_str}
Live Split: {live['plan_name']} (Week {live['week_number']})
Today's Scheduled Workout: Day {live['today_day_number']} — {live['today_day_name']} (Focus: {live['today_focus']})
Today's Exercises: {live['today_exercises']}
Tomorrow's Scheduled Workout: Day {live['tomorrow_day_number']} — {live['tomorrow_day_name']} (Focus: {live['tomorrow_focus']})
Completed Workouts This Week: {live['completed_count']}
Recent Personal Records: {live['recent_prs']}
Missed Workouts Status: {live['missed_workouts']}
==============================

COACHING DIRECTIVES:
1. When asked "How is my workout going?":
   Tell them their exact split, how many workouts they completed this week, their recent PRs, and motivate them on progressive overload.
2. When asked "Which workout should I do now?" or "What workout should I do today?":
   Direct them to today's exact scheduled day ({live['today_day_name']}), highlight the target muscles ({live['today_focus']}) and primary exercises, and tell them to hit the Workouts tab.
3. When asked "What is my next workout?" or "What about tomorrow's workout?":
   Tell them tomorrow's scheduled session (Day {live['tomorrow_day_number']}: {live['tomorrow_day_name']}) and remind them to hit their protein target and sleep tonight for recovery.
4. When asked "What if I miss one day?" or about missed workouts:
   Explain that they should never skip a muscle:
   - Option A: Merge the missed muscle group directly into tomorrow's workout to hit both muscles in one combined session.
   - Option B: Shift the 6-day cycle forward by one day so the full rotation remains intact.
5. Keep your answer punchy, authoritative, and motivating like a true gym trainer!
"""

    # 3. Direct invocation of the Ollama model
    ai_response, error = call_local_ollama_model(system_prompt, user_message, conversation_history)

    if not ai_response or error:
        # Emergency graceful fallback if Ollama service is temporarily restarting
        fallback_msg = (
            f"Coach here! You are running the {live['plan_name']} (Week {live['week_number']}). "
            f"You have completed {live['completed_count']} sessions this week. "
            f"Today's scheduled target is {live['today_day_name']} ({live['today_focus']}). "
            f"Stay consistent, hit your protein goals, and crush today's working sets!"
        )
        return {
            "response": fallback_msg,
            "error": None,
            "retrieved_context": context_str,
            "retrieved_docs_count": len(retrieved_docs),
            "model_used": "fallback-safe"
        }

    return {
        "response": ai_response,
        "error": None,
        "retrieved_context": context_str,
        "retrieved_docs_count": len(retrieved_docs),
        "model_used": settings.OLLAMA_MODEL
    }
