from django.urls import path
from .consumers import LocationConsumer

websocket_urlpatterns = [
    path('ws/trip/<uuid:trip_id>/', LocationConsumer.as_asgi()),
]
