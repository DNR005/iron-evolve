import os
import json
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
        resp = requests.post(url, json=payload, timeout=1.5)
        if resp.status_code == 200:
            return resp.json().get("embedding")
    except Exception as e:
        pass
    return None

def get_live_workout_context(user):
    """Synthesizes authoritative live training status for the Gym Trainer persona."""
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
    recent_prs = PersonalRecord.objects.filter(user=user).order_by('-date_achieved')[:2]
    pr_str = ", ".join([f"{pr.exercise.name} ({pr.weight_kg}kg x {pr.reps})" for pr in recent_prs]) or "None logged yet"

    return {
        "plan_name": plan.name if plan else "6-Day Split",
        "split_type": plan.split_type if plan else "ppl",
        "week_number": getattr(plan, 'week_number', 1) if plan else 1,
        "today_day": today_day,
        "tomorrow_day": tomorrow_day,
        "completed_count": completed_count,
        "recent_prs": pr_str,
    }

def build_user_context_documents(user):
    """
    Extracts authoritative structured data from PostgreSQL and formats
    distinct contextual documents for semantic retrieval.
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
    today_info = f"Day {live['today_day'].day_number}: {live['today_day'].day_name} ({live['today_day'].target_focus})" if live['today_day'] else "No workout today"
    tomorrow_info = f"Day {live['tomorrow_day'].day_number}: {live['tomorrow_day'].day_name} ({live['tomorrow_day'].target_focus})" if live['tomorrow_day'] else "Rest"
    
    training_live_text = (
        f"Active Split: {live['plan_name']} (Week {live['week_number']}). "
        f"Today's Scheduled Workout: {today_info}. "
        f"Tomorrow's Scheduled Workout: {tomorrow_info}. "
        f"Completed Sessions This Week: {live['completed_count']}. "
        f"Recent Personal Records: {live['recent_prs']}."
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
        print(f"[ChromaDB Sync Notice]: {e}")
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
        return res.get('documents', [[]])[0]
    except Exception:
        docs = build_user_context_documents(user)
        return [d['content'] for d in docs]

def get_trainer_deterministic_reply(user, query):
    """
    Answers trainer-specific questions directly from live database state:
    - How is my workout going?
    - Which workout should I do now?
    - What is my next workout / tomorrow's workout?
    - What if I miss one day?
    """
    q = query.lower()
    live = get_live_workout_context(user)

    if any(k in q for k in ['how is my workout going', 'how am i doing', 'workout progress', 'my workout status']):
        return (
            f"Here is your live workout report:\n\n"
            f"• Active Split: {live['plan_name']} (Week {live['week_number']})\n"
            f"• Weekly Consistency: {live['completed_count']} completed sessions this week.\n"
            f"• Recent Records: {live['recent_prs']}.\n\n"
            f"Keep locked in on progressive overload and maintain strict form on every rep!"
        )

    if any(k in q for k in ['which workout should i do now', 'what workout should i do', 'what should i do now', 'today workout', "today's workout"]):
        if live['today_day']:
            ex_list = ", ".join([we.exercise.name for we in live['today_day'].exercises.all()[:4]])
            return (
                f"Today is Day {live['today_day'].day_number}: {live['today_day'].day_name}!\n\n"
                f"• Target Muscles: {live['today_day'].target_focus}\n"
                f"• Primary Exercises: {ex_list}\n"
                f"• Focus: Strict eccentric control and explosive concentric drive.\n\n"
                f"Head into the Workouts tab, warm up thoroughly, and crush this session!"
            )
        return "You have rest and active mobility scheduled for today. Hydrate and recover!"

    if any(k in q for k in ['next workout', 'tomorrow workout', "tomorrow's workout", 'what about tomorrow']):
        if live['tomorrow_day']:
            return (
                f"Tomorrow is Day {live['tomorrow_day'].day_number}: {live['tomorrow_day'].day_name}!\n\n"
                f"• Focus: {live['tomorrow_day'].target_focus}\n"
                f"• Prep: Prioritize 7-8 hours of sleep and hit your daily protein intake tonight so your muscles are fully fueled."
            )
        return "Tomorrow is scheduled for active recovery and mobility."

    if any(k in q for k in ['miss one day', 'missed workout', 'if i miss a day', 'missed a day', 'missed one day']):
        return (
            f"If you miss a day, here is how we handle it like an athlete:\n\n"
            f"1. Merge into Tomorrow (Two Muscles in One Day): You can merge the missed muscle group directly into tomorrow's workout! The app will automatically pair both routines together in your active session.\n"
            f"2. Shift the Schedule: You can shift the 6-day cycle forward by one day so your full rotation stays intact.\n\n"
            f"Never skip a muscle group. Adapt, adjust, and keep moving forward!"
        )

    return None

def call_local_ollama_qwen(system_prompt, user_prompt):
    url = f"{settings.OLLAMA_HOST}/api/generate"
    combined_prompt = f"{system_prompt}\n\nUser Question:\n{user_prompt}\n\nGYM TRAINER AI:"
    payload = {
        "model": settings.OLLAMA_MODEL,
        "prompt": combined_prompt,
        "stream": False,
        "options": {"temperature": 0.4, "top_p": 0.9, "num_predict": 400}
    }
    try:
        resp = requests.post(url, json=payload, timeout=20)
        if resp.status_code == 200:
            raw = resp.json().get("response", "")
            if "<think>" in raw and "</think>" in raw:
                raw = raw.split("</think>")[-1].strip()
            return raw, None
        return None, f"Ollama HTTP {resp.status_code}"
    except Exception as e:
        return None, str(e)

def generate_forge_ai_response(user, user_message, conversation_history=None):
    # 1. Check for instant deterministic Gym Trainer answer first
    deterministic = get_trainer_deterministic_reply(user, user_message)
    if deterministic:
        return {
            "response": deterministic,
            "error": None,
            "retrieved_context": "Direct PostgreSQL Live Training Context",
            "retrieved_docs_count": 1
        }

    # 2. Retrieve personal fitness context
    retrieved_docs = retrieve_user_context(user, user_message, n_results=4)
    context_str = "\n".join([f"- {doc}" for doc in retrieved_docs])

    system_prompt = f"""You are the Head Gym Trainer inside IRON FORGE.
You speak like an elite, knowledgeable, direct, motivating strength & conditioning coach.
Minimal words, bold statements, highly productive advice. No fluff.

=== ATHLETE DATABASE TRUTH ===
{context_str}
==============================

CORE RULES:
1. Always address questions like a real gym trainer (commanding, encouraging, direct).
2. Answer based on their actual 6-day split and live database stats.
3. If asked about missed workouts, explain: either merge missed muscles into tomorrow or shift the rotation by 1 day.
"""

    ai_response, error = call_local_ollama_qwen(system_prompt, user_message)

    if not ai_response or error:
        # Fallback to smart trainer summary
        live = get_live_workout_context(user)
        fallback_msg = (
            f"Trainer here! You are running the {live['plan_name']} (Week {live['week_number']}). "
            f"You have {live['completed_count']} completed workouts this week. "
            f"Focus on strict form and progressive overload. Ask me what workout to do today or about tomorrow's plan!"
        )
        return {
            "response": fallback_msg,
            "error": None,
            "retrieved_context": context_str,
            "retrieved_docs_count": len(retrieved_docs)
        }

    return {
        "response": ai_response,
        "error": None,
        "retrieved_context": context_str,
        "retrieved_docs_count": len(retrieved_docs)
    }
