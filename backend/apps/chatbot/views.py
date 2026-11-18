from rest_framework import status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import ChatConversation, ChatMessage, VectorIndexStatus
from .serializers import ChatConversationSerializer, ChatMessageSerializer, VectorIndexStatusSerializer
from .rag import generate_forge_ai_response, index_user_context

class ChatSendView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user_message = request.data.get('message', '').strip()
        conv_id = request.data.get('conversation_id')

        if not user_message:
            return Response({'error': 'Message content cannot be empty.'}, status=status.HTTP_400_BAD_REQUEST)

        # Get or create conversation with strict user ownership
        if conv_id:
            conversation = get_object_or_404(ChatConversation, id=conv_id, user=request.user)
        else:
            # Generate short title from first prompt
            title = user_message[:35] + ("..." if len(user_message) > 35 else "")
            conversation = ChatConversation.objects.create(
                user=request.user,
                title=title
            )

        # 1. Save User Message
        user_msg_obj = ChatMessage.objects.create(
            conversation=conversation,
            sender='user',
            content=user_message
        )

        # 2. Fetch recent conversation history
        history = list(conversation.messages.order_by('created_at')[:8])

        # 3. Execute RAG Pipeline with ChromaDB & Ollama Qwen 3 1.7B
        rag_result = generate_forge_ai_response(
            user=request.user,
            user_message=user_message,
            conversation_history=history
        )

        if rag_result.get('error'):
            # Return clear error explaining local AI status
            return Response({
                'error': rag_result['error'],
                'user_message_id': user_msg_obj.id,
                'conversation_id': conversation.id,
                'retrieved_context': rag_result.get('retrieved_context', '')
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        ai_text = rag_result.get('response', '')

        # 4. Save Forge AI Message
        ai_msg_obj = ChatMessage.objects.create(
            conversation=conversation,
            sender='forge_ai',
            content=ai_text,
            retrieved_context_snippet=rag_result.get('retrieved_context', '')
        )

        return Response({
            'conversation_id': conversation.id,
            'message': ChatMessageSerializer(ai_msg_obj).data,
            'retrieved_docs_count': rag_result.get('retrieved_docs_count', 0),
            'context_snippet': rag_result.get('retrieved_context', '')[:300]
        }, status=status.HTTP_200_OK)

class ConversationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        conversations = ChatConversation.objects.filter(user=request.user).order_by('-updated_at')
        serializer = ChatConversationSerializer(conversations, many=True)
        return Response(serializer.data)

    def post(self, request):
        title = request.data.get('title', 'New Fitness Chat').strip()
        conversation = ChatConversation.objects.create(
            user=request.user,
            title=title
        )
        serializer = ChatConversationSerializer(conversation)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

class ConversationDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        conversation = get_object_or_404(ChatConversation, id=pk, user=request.user)
        serializer = ChatConversationSerializer(conversation)
        return Response(serializer.data)

    def delete(self, request, pk):
        conversation = get_object_or_404(ChatConversation, id=pk, user=request.user)
        conversation.delete()
        return Response({'detail': 'Conversation deleted.'}, status=status.HTTP_204_NO_CONTENT)

class ReindexView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        success, count = index_user_context(request.user)
        status_obj, _ = VectorIndexStatus.objects.get_or_create(user=request.user)
        return Response({
            'success': success,
            'indexed_documents': count,
            'status': status_obj.status,
            'last_indexed_at': status_obj.last_indexed_at
        })

class SuggestedPromptsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        prompts = [
            "Analyse my current body composition.",
            "What should I eat today to hit my protein target?",
            "Modify today's workout — I only have 25 minutes.",
            "Suggest an affordable high-protein meal under 100 INR.",
            "I missed yesterday's workout. How should I adjust my schedule?",
            "How much protein do I have left today?",
            "Compare my latest InBody scan with my starting point.",
            "Am I ready to increase weights on my main compound lifts?"
        ]
        return Response(prompts)
