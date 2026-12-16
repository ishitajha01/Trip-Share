from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Trip, TripMember


class TripTests(APITestCase):
    def setUp(self):
        self.owner = get_user_model().objects.create_user(username='owner', password='River!Forest93')
        self.other = get_user_model().objects.create_user(username='other', password='Mountain!Trail84')

    def test_create_private_join_and_permissions(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post('/api/trips/', {'name': 'Mountain trip', 'is_private': True}, format='json')
        self.assertEqual(response.status_code, 201)
        trip = Trip.objects.get(pk=response.data['id'])
        self.assertEqual(trip.owner, self.owner)
        self.assertTrue(TripMember.objects.filter(trip=trip, user=self.owner, role='owner').exists())
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(f'/api/trips/{trip.pk}/').status_code, 404)
        self.assertEqual(self.client.post('/api/trips/join/', {'invite_code': trip.invite_code}, format='json').status_code, 201)
        self.assertEqual(self.client.post('/api/trips/join/', {'invite_code': trip.invite_code}, format='json').status_code, 200)
        self.assertEqual(len(self.client.get(f'/api/trips/{trip.pk}/').data['trip_members']), 2)
        self.assertEqual(self.client.patch(f'/api/trips/{trip.pk}/', {'name': 'Changed'}, format='json').status_code, 403)
        self.assertEqual(self.client.post(f'/api/trips/{trip.pk}/end/').status_code, 403)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(f'/api/trips/{trip.pk}/end/').status_code, 200)
        trip.refresh_from_db()
        self.assertEqual(trip.status, 'ended')
