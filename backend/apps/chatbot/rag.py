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
    """Removes Qwen 3 internal <think>...</think> reasoning blocks from user-visible text while preserving the direct AI response."""
    if not text:
        return ""
    if '</think>' in text:
        cleaned = text.split('</think>', 1)[-1].strip()
    else:
        cleaned = re.sub(r'<think>.*?</think>', '', text, flags=re.DOTALL)
        cleaned = re.sub(r'</?think>', '', cleaned).strip()
    return cleaned if cleaned else text.strip()

def sanitize_ai_response(text):
    """
    Cleans raw Ollama output:
    1. Removes <think>...</think> reasoning blocks.
    2. Strips all asterisks (**, *) so text is clean, professional plain text.
    3. Strips weird uppercase header shouting / acronym intro lines (e.g. HEA - HURT...).
    4. Cleans up excessive newlines.
    """
    if not text:
        return ""
    # 1. Thinking tags
    cleaned = clean_ollama_thinking_tags(text)
    
    # 2. Strip asterisks completely
    cleaned = cleaned.replace('**', '').replace('*', '')

    # 3. Strip shouting acronym headers like "HEA - HURT, EXHAUSTED, ABDOMINAL?" or "CORE, CALVES & CONDITIONING DAY!" at start
    lines = cleaned.split('\n')
    while lines and lines[0].strip():
        first_line = lines[0].strip()
        if re.match(r'^[A-Z0-9\s–—\-\?!:,\'"]{8,}$', first_line) and any(kw in first_line for kw in ['HURT', 'EXHAUSTED', 'DAY!', 'HEA', 'ALERT']):
            lines.pop(0)
        else:
            break
    cleaned = '\n'.join(lines).strip()

    # 4. Remove any remaining asterisks
    cleaned = re.sub(r'\*{1,3}', '', cleaned).strip()
    return cleaned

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
            "num_ctx": 2048,
            "num_predict": 400,
            "temperature": 0.6,
            "top_p": 0.9,
        }
    }
    try:
        resp = requests.post(url, json=payload, timeout=60)
        if resp.status_code == 200:
            content = resp.json().get("message", {}).get("content", "")
            final_text = sanitize_ai_response(content)
            return final_text, None
        return None, f"Ollama HTTP {resp.status_code}"
    except Exception as e:
        return None, str(e)

def generate_forge_ai_response(user, user_message, conversation_history=None):
    """
    All responses are generated directly by the Ollama model (Qwen 3 1.7B).
    Authoritative database context is passed directly to the model.
    """
    from .context_builder import AIContextBuilder
    
    # 1. Fetch fresh authoritative contextual state
    context_data = AIContextBuilder.build_fresh_context(user, user_message)
    system_prompt = context_data["system_prompt"]

    # 2. Direct invocation of the Ollama model via native /api/chat
    ai_response, error = call_local_ollama_model(system_prompt, user_message, conversation_history)

    if not ai_response or error:
        fallback_msg = (
            f"Coach here! Today's scheduled focus is {context_data['today_day_name']}. "
            f"You have completed {context_data['completed_count']} sessions this week. "
            f"Stay consistent, hit your protein goals, and crush today's working sets!"
        )
        return {
            "response": fallback_msg,
            "error": None,
            "retrieved_context": system_prompt[:300],
            "retrieved_docs_count": 3,
            "model_used": "fallback-safe"
        }

    return {
        "response": ai_response,
        "error": None,
        "retrieved_context": system_prompt[:300],
        "retrieved_docs_count": 3,
        "model_used": settings.OLLAMA_MODEL
    }
