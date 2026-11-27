from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # API Endpoints
    path('api/auth/', include('apps.accounts.urls')),
    path('api/profile/', include('apps.profiles.urls')),
    path('api/onboarding/', include('apps.profiles.onboarding_urls')),
    path('api/inbody/', include('apps.body_analysis.urls')),
    path('api/goals/', include('apps.goals.urls')),
    path('api/training/', include('apps.training.urls')),
    path('api/nutrition/', include('apps.nutrition.urls')),
    path('api/progress/', include('apps.progress.urls')),
    path('api/evolve/', include('apps.progress.evolve_urls')),
    path('api/dashboard/', include('apps.core.dashboard_urls')),
    path('api/forge/', include('apps.chatbot.urls')),
    path('api/realtime/', include('apps.realtime.urls')),
    path('api/health/', include('apps.core.health_urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
