# backend/trips/serializers.py
# TripShare — Trips & Invite Domain
# Branch: feature/i2-trips-invite
#
# ── SERIALIZER HIERARCHY ─────────────────────────────────────────────────────
#
#   TripMemberSerializer        Flat read-only member rows (used by both
#                               TripSerializer and TripDetailSerializer).
#
#   TripSerializer              Lightweight list serializer — used for
#                               GET /api/trips/ (list) and POST /api/trips/
#                               (create). Does NOT nest member data to keep
#                               list responses fast.
#
#   TripDetailSerializer        Full detail serializer — used for
#                               GET /api/trips/<id>/ (retrieve),
#                               PATCH /api/trips/<id>/ (partial update).
#                               Nests the full trip_members roster.
#
#   JoinTripSerializer          Write-only input serializer — used for
#                               POST /api/trips/join/. Accepts invite_code,
#                               validates it against the database, and returns
#                               the joined trip via TripDetailSerializer.
#
# ── DEFECT FIXES APPLIED ─────────────────────────────────────────────────────
#
#   FIX 1 — Ghost field removed:
#     The old serializer listed 'is_public' in Meta.fields and read_only_fields,
#     but models.py no longer has an is_public column (renamed to is_private).
#     DRF raises "Field name is_public is not valid for model Trip" on every
#     request when a non-existent field appears in Meta.fields.
#     Resolution: 'is_public' removed from all field lists.
#
#   FIX 2 — create() column reference corrected:
#     Trip.objects.create(..., is_public=not is_private, ...) referenced the
#     deleted column, raising TypeError on every POST /api/trips/.
#     Resolution: create() now writes is_private directly to the correct column.
#
#   FIX 3 — to_representation() attribute error removed:
#     The old to_representation() read instance.is_public which no longer
#     exists, raising AttributeError on every serialization.
#     Resolution: to_representation() removed entirely. is_private is a real
#     model field and DRF serializes it automatically with no override needed.
#
#   FIX 4 — is_private write_only=True corrected:
#     The frontend reads is_private from GET responses to render the privacy
#     badge in TripDetailScreen. write_only=True strips the field from all
#     read payloads, making the badge always show the default value.
#     Resolution: is_private is a standard read/write field with no modifier.
#
#   FIX 5 — TripDetailSerializer and JoinTripSerializer implemented:
#     Neither existed in the original file. Both are required by the Stage 4
#     roadmap and the TripViewSet's retrieve and join_trip actions.
#
# ── TAXONOMY CONTRACT ────────────────────────────────────────────────────────
#
#   Field name used across this file: invite_code (snake_case)
#   Prohibited legacy names: invite_token, token — must not appear anywhere.
#
# ── MODEL CROSS-REFERENCE ────────────────────────────────────────────────────
#
#   Trip.id               → UUIDField (primary key)
#   Trip.name             → CharField(max_length=255)
#   Trip.description      → TextField(blank=True)
#   Trip.start_date       → DateField(null=True, blank=True)
#   Trip.end_date         → DateField(null=True, blank=True)
#   Trip.owner            → ForeignKey(settings.AUTH_USER_MODEL)
#   Trip.is_private       → BooleanField(default=False)   ← renamed from is_public
#   Trip.status           → CharField, choices=['active','ended'], default='active'
#   Trip.invite_code      → CharField(max_length=20, unique=True, blank=True)
#   Trip.created_at       → DateTimeField(auto_now_add=True)
#   Trip.updated_at       → DateTimeField(auto_now=True)
#
#   TripMember.trip       → ForeignKey(Trip, related_name='members')
#   TripMember.user       → ForeignKey(settings.AUTH_USER_MODEL)
#   TripMember.role       → CharField, choices=['owner','member','guest']
#   TripMember.is_online  → BooleanField(default=False)
#   TripMember.joined_at  → DateTimeField(auto_now_add=True)

from django.conf import settings
from rest_framework import serializers

from .models import Trip, TripMember


# ─────────────────────────────────────────────────────────────────────────────
# TripMemberSerializer
# ─────────────────────────────────────────────────────────────────────────────
# Flat read-only serializer for the TripMember join table.
#
# Used as a nested child in both TripDetailSerializer (full detail view) and
# as a standalone read source for the member roster in MembersLocationScreen.
#
# SOURCE MAPPING:
#   TripMember.user.username → username  (CharField with source traversal)
#   TripMember.user.id       → user_id   (read-only, used by frontend avatar key)
#   TripMember.role          → role      (direct field)
#   TripMember.is_online     → is_online (driven by Socket.IO presence events)
#   TripMember.joined_at     → joined_at (ISO 8601 string)
#
# WHY user_id AND NOT user:
#   Nesting a full UserSerializer here would pull in password hash and email
#   fields from I1's user model — a security leak we must explicitly block.
#   Flattening to just user_id and username gives the frontend everything it
#   needs (avatar initials, online dot keying) with no sensitive data exposure.
class TripMemberSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    user_id  = serializers.IntegerField(source='user.id',   read_only=True)

    class Meta:
        model  = TripMember
        fields = [
            'id',
            'user_id',
            'username',
            'role',
            'is_online',
            'joined_at',
        ]
        # All fields are read-only — TripMember rows are created and updated
        # by the join_trip and socket presence handlers, not by direct
        # serializer writes.
        read_only_fields = fields


# ─────────────────────────────────────────────────────────────────────────────
# TripSerializer
# ─────────────────────────────────────────────────────────────────────────────
# Lightweight list + create serializer.
#
# Used by:
#   GET  /api/trips/        → list of trips the authenticated user belongs to
#   POST /api/trips/        → create a new trip
#
# Deliberately EXCLUDES nested trip_members to keep the list response payload
# small. Member data is only needed on the detail view — fetching it for every
# card in the HomeScreen / TripsScreen list would be wasteful.
#
# PRIVACY FIELD:
#   is_private maps directly to the model column with no inversion.
#   Frontend sends:  { "is_private": true }   for private trips
#                    { "is_private": false }   for public trips
#   DRF writes that value straight to Trip.is_private — no boolean flip needed.
#
# OWNER FIELD:
#   owner_username is injected as a read-only derived field so the frontend
#   can display "Created by <username>" without a separate API call.
#   The owner FK itself is not exposed in the response to avoid leaking
#   the user's primary key unnecessarily.
#
# MEMBER COUNT:
#   member_count is a SerializerMethodField that counts the members relation
#   in Python rather than annotating the queryset. For list views with typical
#   trip counts (<50 per user) this is acceptable. If the list grows large,
#   replace with a queryset annotation (Count('members')) in the viewset's
#   get_queryset() and switch to an IntegerField pointing to the annotation.
class TripSerializer(serializers.ModelSerializer):
    owner_username = serializers.CharField(
        source='owner.username',
        read_only=True,
    )
    member_count = serializers.SerializerMethodField()

    class Meta:
        model  = Trip
        fields = [
            'id',
            'name',
            'description',
            'start_date',
            'end_date',
            'owner_username',
            'is_private',
            'status',
            'invite_code',
            'member_count',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'owner_username',
            'status',
            'invite_code',
            'member_count',
            'created_at',
            'updated_at',
        ]

    def get_member_count(self, obj):
        # obj.members is the related manager from TripMember.trip FK with
        # related_name='members'. .count() issues a single COUNT(*) query.
        return obj.members.count()

    def validate(self, attrs):
        start = attrs.get('start_date', getattr(self.instance, 'start_date', None))
        end = attrs.get('end_date', getattr(self.instance, 'end_date', None))
        if start and end and end < start:
            raise serializers.ValidationError({'end_date': 'End date must be on or after the start date.'})
        return attrs

    def create(self, validated_data):
        # owner is injected from request.user in the viewset's perform_create()
        # or directly here via self.context['request'].user.
        #
        # SECURITY: owner must NEVER come from the client payload. DRF would
        # accept a writeable owner field and let any authenticated user assign
        # any owner they like. We block this by setting owner in code.
        owner = self.context['request'].user

        # FIX 2 APPLIED: write directly to is_private — no is_public inversion.
        # validated_data already contains is_private from the client payload.
        # Trip.save() generates invite_code automatically if blank.
        trip = Trip.objects.create(
            owner=owner,
            **validated_data,
        )

        # Auto-enroll the creator as an 'owner' role TripMember with
        # is_online=True (they are actively creating the trip right now).
        # This makes the creator appear in the member roster immediately
        # without requiring a separate join call.
        TripMember.objects.create(
            trip=trip,
            user=owner,
            role='owner',
            is_online=True,
        )

        return trip


# ─────────────────────────────────────────────────────────────────────────────
# TripDetailSerializer
# ─────────────────────────────────────────────────────────────────────────────
# Full detail serializer with nested member roster.
#
# Used by:
#   GET   /api/trips/<id>/    → full trip view (TripDetailScreen)
#   PATCH /api/trips/<id>/    → partial update of name, description, dates
#
# Extends TripSerializer to inherit all base fields, then adds:
#   trip_members → nested TripMemberSerializer array (read-only)
#
# WHY A SEPARATE SERIALIZER RATHER THAN A DEPTH FLAG:
#   depth=1 on TripSerializer would nest ALL related objects including the
#   owner FK (exposing password hash, email) and any future FK additions.
#   A separate serializer gives explicit control over exactly which nested
#   fields are exposed, which is required for the security boundary between
#   I1's user model and I2's trip model.
#
# PARTIAL UPDATE:
#   The viewset calls this serializer with partial=True for PATCH requests.
#   No additional configuration is needed here — ModelSerializer handles
#   partial validation automatically when instantiated with partial=True.
class TripDetailSerializer(TripSerializer):
    # Nested member roster pulled from the 'members' related manager
    # (TripMember.trip FK with related_name='members').
    # read_only=True because member roster is managed by the join_trip
    # action and Socket.IO presence events, not by direct PATCH.
    trip_members = TripMemberSerializer(
        source='members',
        many=True,
        read_only=True,
    )

    class Meta(TripSerializer.Meta):
        # Extend the parent field list with trip_members.
        # Inheriting TripSerializer.Meta keeps all existing fields, read_only_fields,
        # and extra_kwargs in sync — no duplication needed.
        fields = TripSerializer.Meta.fields + ['trip_members']
        read_only_fields = TripSerializer.Meta.read_only_fields + ['trip_members']


# ─────────────────────────────────────────────────────────────────────────────
# JoinTripSerializer
# ─────────────────────────────────────────────────────────────────────────────
# Write-only input serializer for the join_trip custom action.
#
# Used by:
#   POST /api/trips/join/
#   Request body: { "invite_code": "ABCD1234" }
#
# CONTRACT:
#   Field name is exactly invite_code — matching the frontend Axios payload
#   and the Trip.invite_code model column. The legacy name invite_token must
#   never appear here or in any API response.
#
# VALIDATION FLOW:
#   1. validate_invite_code() looks up the Trip by invite_code.
#   2. Raises ValidationError with a 404-style message if not found.
#      (The viewset returns HTTP 400 by default for validation errors.
#      If a 404 response is preferred, raise NotFound() from the viewset
#      after calling serializer.is_valid().)
#   3. Stores the resolved Trip instance on self.validated_data['trip']
#      so the viewset can access it without a second DB query.
#
# IDEMPOTENCY:
#   The viewset's join_trip action uses get_or_create on TripMember so
#   calling POST /api/trips/join/ twice with the same invite_code returns
#   the existing membership rather than raising a unique_together error.
#   This serializer does not need to handle idempotency — it only validates
#   the code and resolves the trip.
#
# SECURITY:
#   invite_code is write_only=True so it is never echoed back in the response.
#   The response body is the full trip payload rendered by TripDetailSerializer,
#   which already includes invite_code as a read-only field from the model.
#   Echoing the user-supplied code separately would be redundant and confusing.
class JoinTripSerializer(serializers.Serializer):
    # invite_code — the only accepted input field.
    # max_length matches Trip.invite_code CharField(max_length=20).
    # write_only=True prevents the raw input code from appearing in the
    # response envelope alongside the trip data.
    invite_code = serializers.CharField(
        max_length=20,
        write_only=True,
        required=True,
        trim_whitespace=True,
    )

    def validate_invite_code(self, value):
        # Normalise to uppercase to match the generation logic in Trip.save()
        # which uses str(uuid.uuid4())[:8].upper(). A user who types the code
        # in lowercase (e.g. from a shared screenshot) should not be rejected.
        normalised = value.strip().upper()

        try:
            trip = Trip.objects.get(invite_code=normalised)
        except Trip.DoesNotExist:
            raise serializers.ValidationError(
                'No trip found with this invite code. '
                'Please check the code and try again.'
            )

        # Store the resolved Trip instance in validated_data under 'trip'
        # so the viewset can do:
        #   trip = serializer.validated_data['trip']
        # without issuing a second Trip.objects.get() query.
        self.context['resolved_trip'] = trip

        # Return the normalised code so validated_data['invite_code'] is clean.
        return normalised

    def validate(self, attrs):
        # Attach the resolved trip to validated_data so viewset code can
        # access it via:  serializer.validated_data.get('trip')
        # This pattern avoids the viewset needing to reach into serializer
        # internals (self.context) which is less clean.
        attrs['trip'] = self.context.get('resolved_trip')
        return attrs
