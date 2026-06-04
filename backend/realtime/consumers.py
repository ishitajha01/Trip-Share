import json
from channels.generic.websocket import AsyncWebsocketConsumer


class LocationConsumer(AsyncWebsocketConsumer):
    """
    WebSocket consumer for real-time location sharing.
    Each trip gets its own channel group: trip_{trip_id}
    Stage 1: Basic structure only.
    Stage 2: Will add auth, presence, and location broadcasting.
    """

    async def connect(self):
        self.trip_id = self.scope['url_route']['kwargs']['trip_id']
        self.group_name = f'trip_{self.trip_id}'

        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()
        print(f'[LocationConsumer] Client connected to trip {self.trip_id}')

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )
        print(f'[LocationConsumer] Client disconnected from trip {self.trip_id}')

    async def receive(self, text_data):
        data = json.loads(text_data)
        event_type = data.get('type')

        if event_type == 'location_update':
            await self.channel_layer.group_send(
                self.group_name,
                {
                    'type': 'broadcast_location',
                    'memberId': data.get('memberId'),
                    'latitude': data.get('latitude'),
                    'longitude': data.get('longitude'),
                    'accuracy': data.get('accuracy'),
                }
            )

    async def broadcast_location(self, event):
        await self.send(text_data=json.dumps({
            'type': 'location_update',
            'memberId': event['memberId'],
            'latitude': event['latitude'],
            'longitude': event['longitude'],
            'accuracy': event['accuracy'],
        }))