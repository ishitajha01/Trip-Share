from asgiref.sync import async_to_sync
from channels.testing import WebsocketCommunicator
from django.contrib.auth import get_user_model
from django.test import TransactionTestCase
from rest_framework_simplejwt.tokens import RefreshToken

from tripshare.asgi import application
from trips.models import Trip, TripMember


class LocationTests(TransactionTestCase):
    def setUp(self):
        self.users = [get_user_model().objects.create_user(username=f'user{i}') for i in range(3)]
        self.trip = Trip.objects.create(name='Trip', owner=self.users[0], is_private=True)
        for user in self.users[:2]:
            TripMember.objects.create(trip=self.trip, user=user)
        self.tokens = [str(RefreshToken.for_user(user).access_token) for user in self.users]

    def test_only_members_can_share_and_identity_is_from_token(self):
        async_to_sync(self.exercise_sockets)()

    async def exercise_sockets(self):
        path = f'/ws/trip/{self.trip.pk}/'
        sockets = [WebsocketCommunicator(application, path) for _ in self.users]
        for socket, token in zip(sockets, self.tokens):
            self.assertTrue((await socket.connect())[0])
            await socket.send_json_to({'type': 'authenticate', 'token': token})
        self.assertEqual((await sockets[2].receive_output())['code'], 4403)
        for socket in sockets[:2]:
            await self.receive_type(socket, 'ready')
        await sockets[0].send_json_to({'type': 'location_update', 'userId': 999, 'latitude': 12.5, 'longitude': 77.5})
        event = await self.receive_type(sockets[1], 'location_update')
        self.assertEqual(event['userId'], self.users[0].pk)
        self.assertEqual(event['latitude'], 12.5)
        for socket in sockets:
            await socket.disconnect()

    async def receive_type(self, socket, event_type):
        for _ in range(20):
            event = await socket.receive_json_from(timeout=3)
            if event['type'] == event_type:
                return event
        self.fail(f'No {event_type} event received')
