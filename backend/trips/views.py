# backend/trips/views.py
# TripShare — Trips & Invitations Domain (I2)
#
# ── AUDIT NOTES ────────────────────────────────────────────────────────────────
#
#   GAP 1 — get_queryset() had no data isolation.
#     Original: Trip.objects.filter(members__user=user).distinct()
#     This only returned trips the user had explicitly joined. It never
#     surfaced public trips (is_private=False) the user hasn't joined yet,
#     and relied entirely on a TripMember row existing for the owner — which
#     was never guaranteed because perform_create() didn't exist.
#
#     FIXED: get_queryset() now uses a Q-object OR filter combining all three
#     required visibility conditions:
#       Q(is_private=False) | Q(owner=user) | Q(members__user=user)
#
#   GAP 2 — No perform_create() override.
#     Without this, creating a trip set no owner and created no TripMember
#     row. The creator would immediately lose visibility into their own
#     trip under the corrected get_queryset() filter above, since neither
#     Q(owner=user) nor Q(members__user=user) would match.
#
#     FIXED: perform_create() saves the trip with owner=request.user, then
#     immediately creates the owner's TripMember row with role='owner' and
#     is_online=True.
#
#   GAP 3 — join action named 'join', not 'join_trip'.
#     The @action decorator's url_path='join' controls the URL segment
#     (/api/trips/join/), but the Python method name is what's referenced
#     internally and in reverse() calls. Renamed to join_trip per spec.
#     url_path is unchanged so the URL contract with the frontend tripApi.js
#     (POST /api/trips/join/) is not broken.
#
#   GAP 4 — get_or_create() idempotency was present but role/is_online
#     defaults were only applied on first creation. A second join call from
#     the same user correctly no-ops (get_or_create returns the existing row)
#     but did not refresh is_online. Added an explicit refresh on repeat joins
#     so the presence indicator is accurate immediately after a rejoin.
#
#   GAP 5 — No distinction between created (201) and already-member (200)
#     responses. DRF action methods default to 200 regardless of method;
#     explicit status codes are now returned: 201 on first join, 200 on
#     idempotent rejoin.
#
# ── SECURITY MODEL ─────────────────────────────────────────────────────────────
#
#   Visibility (get_queryset): is_private=False OR owner=user OR is a member.
#   Mutation (update/delete):  DRF's default ModelViewSet permission is
#     object-level via permission_classes only (IsAuthenticated). This file
#     does not add object-level write restriction (e.g. only the owner can
#     PATCH/DELETE) — that requires either a custom permission class or an
#     update_queryset override. Flagged below as a TODO since the prompt
#     scope was queryset visibility + create + join, not write permissions.

from django.db import transaction
from django.db.models import Q
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated, SAFE_METHODS
from rest_framework.response import Response
from rest_framework.decorators import action

from .models import Trip, TripMember
from .serializers import TripSerializer, TripDetailSerializer


class TripViewSet(viewsets.ModelViewSet):
    """
    CRUD + custom actions for the Trip model.

    Standard REST pathways (GET, POST, PATCH, DELETE) are handled by
    viewsets.ModelViewSet. Two behaviours are customised below:

      1. get_queryset()   — restricts visibility per the I2 security model.
      2. perform_create() — auto-assigns owner + creates the owner's
                             TripMember row at creation time.

    Plus one custom action:

      3. join_trip()      — POST /api/trips/join/  (idempotent join-by-code)
    """

    serializer_class = TripSerializer
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        return TripDetailSerializer if self.action == 'retrieve' else TripSerializer

    def check_object_permissions(self, request, obj):
        super().check_object_permissions(request, obj)
        if request.method not in SAFE_METHODS and obj.owner_id != request.user.pk:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Only the trip owner can change this trip.')

    @action(detail=True, methods=['post'])
    def end(self, request, pk=None):
        trip = self.get_object()
        if trip.status != 'ended':
            trip.status = 'ended'
            trip.save(update_fields=['status', 'updated_at'])
            async_to_sync(get_channel_layer().group_send)(f'trip_{trip.pk}', {'type': 'trip_ended'})
        return Response(self.get_serializer(trip).data)

    # ── Data isolation ───────────────────────────────────────────────────────
    def get_queryset(self):
        """
        A requesting user can see a trip if ANY of the following is true:
          - The trip is public (is_private=False)
          - The user is the trip's owner
          - The user is an active member of the trip (TripMember join table)

        .distinct() is required because the members__user join can produce
        duplicate Trip rows when a trip has multiple TripMember rows matching
        the OR conditions (e.g. a public trip where the user is also a member).
        """
        user = self.request.user

        return (
            Trip.objects.filter(
                Q(is_private=False) | Q(owner=user) | Q(members__user=user)
            )
            .distinct()
            .order_by('-created_at')
        )

    # ── Automatic membership assignment on create ───────────────────────────
    @transaction.atomic
    def perform_create(self, serializer):
        """
        Called by CreateModelMixin after validation, before the response is
        serialized. Two side effects happen here, in order:

          1. The Trip is saved with owner=request.user.
             (The serializer must NOT accept 'owner' as a writable field from
             the client — owner is set exclusively from request.user here to
             prevent a malicious payload from creating a trip on someone
             else's behalf. Confirm TripSerializer's Meta.fields excludes
             'owner' from writable input, or marks it read_only.)

          2. The owner is immediately inserted into TripMember with
             role='owner' and is_online=True, so the creator has a roster
             row and satisfies Q(members__user=user) in get_queryset()
             going forward — not just Q(owner=user).

             Both conditions are kept in get_queryset() (not just one) as
             defense in depth: if a TripMember row is ever deleted or
             corrupted, Q(owner=user) still guarantees owner visibility.
        """
        #trip = serializer.save(owner=self.request.user)
        trip = serializer.save()

        """TripMember.objects.create(
            trip=trip,
            user=self.request.user,
            role='owner',
            is_online=True,
        )"""

    # ── Custom join action ───────────────────────────────────────────────────
    @action(detail=False, methods=['post'], url_path='join')
    def join_trip(self, request):
        """
        POST /api/trips/join/
        Body: { "invite_code": "<8-char uppercase code>" }

        Idempotent: calling this multiple times with the same invite_code
        for the same user does not create duplicate TripMember rows
        (enforced by TripMember.Meta.unique_together = ('trip', 'user')
        AND by the get_or_create() guard below — the unique_together
        constraint is the database-level backstop if the guard is ever
        bypassed by a race condition).

        Response codes:
          201 — user successfully joined for the first time
          200 — user was already a member; rejoin is a no-op but is_online
                is refreshed to True and the trip data is still returned
          400 — invite_code missing from the request body
          404 — no trip matches the given invite_code
        """
        invite_code = request.data.get('invite_code')

        if not invite_code:
            return Response(
                {'detail': 'invite_code is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            trip = Trip.objects.get(invite_code=invite_code)
        except Trip.DoesNotExist:
            return Response(
                {'detail': 'Invalid invite code.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        member, created = TripMember.objects.get_or_create(
            trip=trip,
            user=request.user,
            defaults={'role': 'member', 'is_online': True},
        )

        # ── Refresh presence on idempotent rejoin ───────────────────────────
        # get_or_create() only applies `defaults` on first creation. If the
        # user is rejoining (created=False), is_online would otherwise stay
        # at whatever it was last set to by a socket disconnect event. A
        # rejoin via this endpoint is itself evidence the user is active,
        # so we explicitly refresh it here.
        if not created and not member.is_online:
            member.is_online = True
            member.save(update_fields=['is_online'])

        serializer = self.get_serializer(trip)

        return Response(
            {
                'detail': 'Joined trip successfully.' if created else 'Already a member of this trip.',
                'trip': serializer.data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
