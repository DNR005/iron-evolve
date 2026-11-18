import requests
from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db import connection
from django.conf import settings
from apps.chatbot.rag import get_chroma_collection

class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        health = {
            "status": "healthy",
            "database": "unknown",
            "ollama": "unknown",
            "chromadb": "unknown",
        }

        # 1. PostgreSQL check
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1;")
                row = cursor.fetchone()
                health["database"] = "connected (PostgreSQL)" if row else "error"
        except Exception as e:
            health["database"] = f"error: {str(e)}"
            health["status"] = "degraded"

        # 2. Ollama check
        try:
            res = requests.get(f"{settings.OLLAMA_HOST}/api/tags", timeout=3)
            if res.status_code == 200:
                models = [m['name'] for m in res.json().get('models', [])]
                health["ollama"] = f"connected ({len(models)} models available)"
            else:
                health["ollama"] = f"HTTP {res.status_code}"
                health["status"] = "degraded"
        except Exception:
            health["ollama"] = "unavailable (ensure Ollama is running on port 11434)"
            health["status"] = "degraded"

        # 3. ChromaDB check
        try:
            col = get_chroma_collection()
            count = col.count()
            health["chromadb"] = f"operational ({count} total records indexed)"
        except Exception as e:
            health["chromadb"] = f"error: {str(e)}"
            health["status"] = "degraded"

        return Response(health, status=status.HTTP_200_OK if health["status"] == "healthy" else status.HTTP_200_OK)

class OllamaHealthView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            res = requests.get(f"{settings.OLLAMA_HOST}/api/tags", timeout=4)
            if res.status_code == 200:
                models = res.json().get('models', [])
                model_names = [m['name'] for m in models]
                has_qwen = any(settings.OLLAMA_MODEL in m for m in model_names)
                has_embed = any(settings.OLLAMA_EMBED_MODEL in m for m in model_names)

                return Response({
                    "connected": True,
                    "host": settings.OLLAMA_HOST,
                    "target_model": settings.OLLAMA_MODEL,
                    "target_model_installed": has_qwen,
                    "embedding_model": settings.OLLAMA_EMBED_MODEL,
                    "embedding_model_installed": has_embed,
                    "available_models": model_names
                })
            return Response({"connected": False, "error": f"HTTP {res.status_code}"}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        except Exception as e:
            return Response({
                "connected": False,
                "error": "Ollama server unreachable at configured host",
                "detail": str(e)
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

class ChromaHealthView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        try:
            col = get_chroma_collection()
            return Response({
                "connected": True,
                "collection_name": col.name,
                "record_count": col.count(),
                "storage_path": str(settings.CHROMA_PERSIST_DIR)
            })
        except Exception as e:
            return Response({
                "connected": False,
                "error": str(e)
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)
