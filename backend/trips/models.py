from django.db import models
from django.conf import settings
import uuid


class Trip(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('ended',  'Ended'),
    ]

    # ── Primary key ───────────────────────────────────────────────────────────
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    # ── Core fields ───────────────────────────────────────────────────────────
    name        = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    # FIX 1: Duplicate declarations removed.
    # Original file declared start_date and end_date twice (lines 15–16 and
    # 19–20). Django resolves duplicates by using the last declaration, so
    # there was no functional impact, but the redundancy was a migration hazard.
    # Each field is now declared exactly once.
    start_date = models.DateField(null=True, blank=True)
    end_date   = models.DateField(null=True, blank=True)

    # ── Relationships ─────────────────────────────────────────────────────────
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_trips',
    )

    # ── Privacy flag ──────────────────────────────────────────────────────────
    # FIX 2: Renamed from is_public (default=False) to is_private (default=False).
    #
    # The original is_public field created a semantic inversion between the
    # backend and the frontend: CreateTripScreen sends { is_private: true }
    # when the user selects "Private", but the old field stored the opposite
    # boolean, so a private trip would be stored as is_public=False and a
    # public trip as is_public=True — correct by accident but confusing and
    # fragile. The serializer previously had to invert the value on every
    # read and write to paper over the mismatch.
    #
    # With is_private the frontend payload maps directly to the database field
    # with no inversion logic required in the serializer:
    #   Frontend sends:  { "is_private": true }
    #   Serializer reads: instance.is_private → True
    #   Stored in DB:    is_private = True
    #
    # Migration note: this rename generates a new column. Run:
    #   python manage.py makemigrations trips
    #   python manage.py migrate trips
    # If data already exists in the database, write a data migration to
    # invert and copy values from is_public before dropping the old column.
    is_private = models.BooleanField(default=False)

    # ── Status ────────────────────────────────────────────────────────────────
    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default='active',
    )

    # ── Invite code ───────────────────────────────────────────────────────────
    # Auto-generated 8-character uppercase alphanumeric string derived from
    # a UUID4. Generated in save() so it is set at the Python layer, not
    # the DB layer, making it database-agnostic and testable without migrations.
    invite_code = models.CharField(max_length=20, unique=True, blank=True)

    # ── Timestamps ────────────────────────────────────────────────────────────
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # ── Invite code generation ────────────────────────────────────────────────
    def save(self, *args, **kwargs):
        if not self.invite_code:
            self.invite_code = str(uuid.uuid4())[:8].upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name

    class Meta:
        ordering = ['-created_at']


class TripMember(models.Model):
    ROLE_CHOICES = [
        ('owner',  'Owner'),
        ('member', 'Member'),
        ('guest',  'Guest'),
    ]

    # ── Relationships ─────────────────────────────────────────────────────────
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='members',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='trip_memberships',
    )

    # ── Member metadata ───────────────────────────────────────────────────────
    role = models.CharField(
        max_length=10,
        choices=ROLE_CHOICES,
        default='member',
    )

    # Driven by Socket.IO presence events from I3's consumers.
    # Default False; updated in real time via member_presence_update events.
    is_online = models.BooleanField(default=False)

    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Prevents a user from being added to the same trip twice.
        unique_together = ('trip', 'user')
        ordering = ['joined_at']

    def __str__(self):
        return f"{self.user.username} in {self.trip.name}"


class LocationUpdate(models.Model):
    # ── Relationships ─────────────────────────────────────────────────────────
    trip = models.ForeignKey(
        Trip,
        on_delete=models.CASCADE,
        related_name='locations',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
    )

    # ── Geolocation payload ───────────────────────────────────────────────────
    # DecimalField with max_digits=9 / decimal_places=6 gives precision to
    # approximately 0.11 metres — sufficient for consumer GPS use cases.
    latitude  = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)

    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        # Most recent location update first — used by the live map view.
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.user.username} @ {self.timestamp}"
