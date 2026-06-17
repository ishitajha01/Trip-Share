from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.decorators import action

from .models import Trip
from .serializers import TripSerializer


class TripViewSet(viewsets.ModelViewSet):
    serializer_class = TripSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Trip.objects.filter(members__user=user).distinct().order_by('-created_at')

    @action(detail=False, methods=['post'], url_path='join')
    def join(self, request):
        invite_code = request.data.get('invite_code')

        if not invite_code:
            return Response({'detail': 'invite_code is required.'}, status=400)

        try:
            trip = Trip.objects.get(invite_code=invite_code)
        except Trip.DoesNotExist:
            return Response({'detail': 'Invalid invite code.'}, status=404)

        trip.members.get_or_create(
            user=request.user,
            defaults={'role': 'member', 'is_online': True},
        )

        serializer = self.get_serializer(trip)
        return Response({
            'detail': 'Joined trip successfully.',
            'trip': serializer.data,
        })
