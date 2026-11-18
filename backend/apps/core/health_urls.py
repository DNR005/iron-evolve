from django.urls import path
from .health_views import HealthCheckView, OllamaHealthView, ChromaHealthView

urlpatterns = [
    path('', HealthCheckView.as_view(), name='health_overview'),
    path('ollama/', OllamaHealthView.as_view(), name='health_ollama'),
    path('chromadb/', ChromaHealthView.as_view(), name='health_chromadb'),
]
