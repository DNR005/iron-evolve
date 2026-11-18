from django.db import models
from django.contrib.auth.models import User

class ChatConversation(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='conversations')
    title = models.CharField(max_length=200, default="New Fitness Inquiry")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"Chat {self.id}: {self.title} ({self.user.username})"

class ChatMessage(models.Model):
    conversation = models.ForeignKey(ChatConversation, on_delete=models.CASCADE, related_name='messages')
    sender = models.CharField(max_length=20, choices=[('user', 'User'), ('forge_ai', 'Forge AI')])
    content = models.TextField()
    retrieved_context_snippet = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"[{self.sender}] {self.content[:30]}..."

class UserFitnessMemory(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='memories')
    doc_type = models.CharField(max_length=50)  # profile, inbody, goal, training, nutrition, progress
    content = models.TextField()
    chroma_id = models.CharField(max_length=100)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('user', 'doc_type')

    def __str__(self):
        return f"Memory for {self.user.username} ({self.doc_type})"

class VectorIndexStatus(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='vector_status')
    last_indexed_at = models.DateTimeField(null=True, blank=True)
    document_count = models.IntegerField(default=0)
    status = models.CharField(max_length=30, default='ready')

    def __str__(self):
        return f"Vector status for {self.user.username} ({self.document_count} docs, {self.status})"
