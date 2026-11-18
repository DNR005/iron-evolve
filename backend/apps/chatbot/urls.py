from django.urls import path
from .views import (
    ChatSendView,
    ConversationListView,
    ConversationDetailView,
    ReindexView,
    SuggestedPromptsView
)

urlpatterns = [
    path('chat/', ChatSendView.as_view(), name='forge_chat'),
    path('conversations/', ConversationListView.as_view(), name='conversations_list'),
    path('conversations/<int:pk>/', ConversationDetailView.as_view(), name='conversation_detail'),
    path('reindex/', ReindexView.as_view(), name='forge_reindex'),
    path('suggested/', SuggestedPromptsView.as_view(), name='suggested_prompts'),
]
