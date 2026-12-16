import asyncio
import math

from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import AccessToken

from trips.models import TripMember


@database_sync_to_async
def authorized_member(token, trip_id):
    try:
        user_id = AccessToken(token)['user_id']
        if not get_user_model().objects.filter(pk=user_id, is_active=True).exists():
            return None
        return TripMember.objects.filter(
            trip_id=trip_id, user_id=user_id, trip__status='active'
        ).values_list('user_id', flat=True).first()
    except (TokenError, KeyError, TypeError, ValueError):
        return None


@database_sync_to_async
def sharing_allowed(user_id):
    preferences = get_user_model().objects.filter(pk=user_id, is_active=True).values_list('preferences', flat=True).first()
    return preferences is not None and preferences.get('location_sharing', True)


class LocationConsumer(AsyncJsonWebsocketConsumer):
    """Authenticate before joining a trip room. Coordinates are never stored."""

    async def connect(self):
        self.trip_id = self.scope['url_route']['kwargs']['trip_id']
        self.group_name = f'trip_{self.trip_id}'
        self.user_id = None
        self.joined = False
        self.sharing = False
        await self.accept()
        self.auth_timeout = asyncio.create_task(self.close_if_unauthenticated())

    async def close_if_unauthenticated(self):
        await asyncio.sleep(10)
        if not self.joined:
            await self.close(code=4401)

    async def disconnect(self, close_code):
        if hasattr(self, 'auth_timeout'):
            self.auth_timeout.cancel()
        if self.joined:
            await self.channel_layer.group_discard(self.group_name, self.channel_name)
            if self.sharing:
                await self.channel_layer.group_send(self.group_name, {
                    'type': 'stop_sharing', 'user_id': self.user_id,
                })
            await self.channel_layer.group_send(self.group_name, {
                'type': 'member_presence', 'user_id': self.user_id, 'online': False,
            })

    async def receive_json(self, content, **kwargs):
        if not isinstance(content, dict):
            await self.close(code=4400)
            return
        event = content.get('type')
        if not self.joined:
            if event != 'authenticate' or not isinstance(content.get('token'), str):
                await self.close(code=4401)
                return
            self.user_id = await authorized_member(content['token'], self.trip_id)
            if self.user_id is None:
                await self.close(code=4403)
                return
            await self.channel_layer.group_add(self.group_name, self.channel_name)
            self.joined = True
            self.auth_timeout.cancel()
            await self.send_json({'type': 'ready', 'userId': self.user_id})
            await self.channel_layer.group_send(self.group_name, {
                'type': 'member_presence', 'user_id': self.user_id, 'online': True,
            })
            await self.channel_layer.group_send(self.group_name, {'type': 'request_location'})
            return

        if event == 'location_update':
            if not await sharing_allowed(self.user_id):
                if self.sharing:
                    self.sharing = False
                    await self.channel_layer.group_send(self.group_name, {'type': 'stop_sharing', 'user_id': self.user_id})
                await self.send_json({'type': 'sharing_disabled'})
                return
            lat, lon = content.get('latitude'), content.get('longitude')
            if (type(lat) not in (int, float) or type(lon) not in (int, float)
                    or not math.isfinite(lat) or not math.isfinite(lon)
                    or not -90 <= lat <= 90 or not -180 <= lon <= 180):
                return
            accuracy = content.get('accuracy')
            if type(accuracy) not in (int, float) or not math.isfinite(accuracy) or accuracy < 0:
                accuracy = None
            self.sharing = True
            await self.channel_layer.group_send(self.group_name, {
                'type': 'broadcast_location', 'user_id': self.user_id,
                'latitude': lat, 'longitude': lon, 'accuracy': accuracy,
            })
        elif event == 'sharing_stopped':
            if not self.sharing:
                return
            self.sharing = False
            await self.channel_layer.group_send(self.group_name, {
                'type': 'stop_sharing', 'user_id': self.user_id,
            })

    async def broadcast_location(self, event):
        await self.send_json({
            'type': 'location_update', 'userId': event['user_id'],
            'latitude': event['latitude'], 'longitude': event['longitude'],
            'accuracy': event['accuracy'],
        })

    async def request_location(self, event):
        await self.send_json({'type': 'request_location'})

    async def member_presence(self, event):
        await self.send_json({'type': 'presence', 'userId': event['user_id'], 'online': event['online']})

    async def stop_sharing(self, event):
        await self.send_json({'type': 'sharing_stopped', 'userId': event['user_id']})

    async def trip_ended(self, event):
        await self.send_json({'type': 'trip_ended'})
        await self.close(code=4403)
