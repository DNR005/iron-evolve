from rest_framework import serializers
from .models import ChatConversation, ChatMessage, VectorIndexStatus

class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ('id', 'sender', 'content', 'retrieved_context_snippet', 'created_at')
        read_only_fields = ('id', 'created_at')

class ChatConversationSerializer(serializers.ModelSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)
    message_count = serializers.IntegerField(source='messages.count', read_only=True)

    class Meta:
        model = ChatConversation
        fields = ('id', 'title', 'message_count', 'messages', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_at', 'updated_at')

class VectorIndexStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = VectorIndexStatus
        fields = '__all__'
        read_only_fields = ('id', 'user')
