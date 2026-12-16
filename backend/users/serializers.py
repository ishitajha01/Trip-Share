"""
users/serializers.py

Serializers for the TripShare authentication and profile module.

Serializer responsibilities:
  - RegisterSerializer      : Validates and creates a new user account.
  - LoginSerializer         : Validates credentials and returns the authenticated user.
  - ProfileSerializer       : Read-only representation of the authenticated user's profile.
  - UpdateProfileSerializer : Handles partial profile updates (username only for now).
  - ChangePasswordSerializer: Validates and applies a password change.

JWT token generation and all view-level logic are intentionally excluded here.
"""

from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

User = get_user_model()


# ---------------------------------------------------------------------------
# RegisterSerializer
# ---------------------------------------------------------------------------

class RegisterSerializer(serializers.ModelSerializer):
    """
    Handles new user registration.

    Validates:
      - username is unique (case-insensitive)
      - email is unique (case-insensitive)
      - password meets Django's built-in password validators
      - confirm_password matches password

    On save: creates the user via create_user() so the password is
    properly hashed and all Django signals fire correctly.
    """

    password = serializers.CharField(
        write_only=True,
        required=True,
        validators=[validate_password],
        style={"input_type": "password"},
    )
    confirm_password = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = ("username", "email", "password", "confirm_password")

    # --- Field-level validation -------------------------------------------

    def validate_email(self, value):
        """Reject registration if the email address is already in use."""
        normalized = value.strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return normalized

    def validate_username(self, value):
        """Reject registration if the username is already taken (case-insensitive)."""
        if User.objects.filter(username__iexact=value.strip()).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value.strip()

    # --- Object-level validation ------------------------------------------

    def validate(self, attrs):
        """Ensure the two password fields match before proceeding."""
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        return attrs

    # --- Create -----------------------------------------------------------

    def create(self, validated_data):
        """
        Remove confirm_password (not a model field) and create the user
        using create_user() so Django hashes the password correctly.
        """
        validated_data.pop("confirm_password")

        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
        )
        return user


# ---------------------------------------------------------------------------
# LoginSerializer
# ---------------------------------------------------------------------------

class LoginSerializer(serializers.Serializer):
    """
    Validates login credentials and surfaces the authenticated user.

    - Does NOT generate tokens; that responsibility belongs to the view.
    - Uses Django's authenticate() so it respects is_active, backends, etc.
    - Looks up the user by email first so the frontend can use email as the
      primary identifier (Django's default authenticate() uses username).
    """

    email = serializers.EmailField(required=True)
    password = serializers.CharField(
        required=True,
        write_only=True,
        style={"input_type": "password"},
    )

    def validate(self, attrs):
        email = attrs.get("email", "").strip().lower()
        password = attrs.get("password", "")

        # Resolve the username that Django's authenticate() expects.
        try:
            user_obj = User.objects.get(email__iexact=email)
        except User.DoesNotExist:
            # Use a generic message to avoid leaking whether the email exists.
            raise serializers.ValidationError({"email": "Invalid email or password."})

        # authenticate() returns None for wrong password or inactive accounts.
        user = authenticate(
            request=self.context.get("request"),
            username=user_obj.username,
            password=password,
        )

        if user is None:
            raise serializers.ValidationError({"password": "Invalid email or password."})

        if not user.is_active:
            raise serializers.ValidationError({"email": "This account has been deactivated."})

        # Surface the resolved user so the view can issue tokens immediately.
        attrs["user"] = user
        return attrs


# ---------------------------------------------------------------------------
# ProfileSerializer
# ---------------------------------------------------------------------------

class ProfileSerializer(serializers.ModelSerializer):
    """
    Read-only serializer for the authenticated user's full profile.

    trips_created and trips_joined are stubbed as SerializerMethodFields
    until the Trip model is implemented. Swap them out for proper
    RelatedField / annotation-backed fields at that point.
    """

    trips_created = serializers.SerializerMethodField()
    trips_joined = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "username",
            "email",
            "avatar",
            "is_guest",
            "trips_created",
            "trips_joined",
            "preferences",
        )
        read_only_fields = fields  # This serializer is strictly read-only.

    # --- Method fields ----------------------------------------------------

    def get_trips_created(self, obj) -> int:
        """
        TODO: Replace with real query once the Trip model exists.
        e.g. return obj.trips_created.count()
        """
        return obj.owned_trips.count()

    def get_trips_joined(self, obj) -> int:
        """
        TODO: Replace with real query once the Trip model exists.
        e.g. return obj.trips_joined.count()
        """
        return obj.trip_memberships.exclude(role='owner').count()


# ---------------------------------------------------------------------------
# UpdateProfileSerializer
# ---------------------------------------------------------------------------

class UpdateProfileSerializer(serializers.ModelSerializer):
    """
    Handles partial profile updates.

    Only `username` is editable at this stage. Extend `fields` and
    `validate_<field>` methods as more profile fields become writable.

    Designed to be called with partial=True from the view so that the
    client can PATCH a single field without supplying the full payload.
    """

    class Meta:
        model = User
        fields = ("username",)

    def validate_username(self, value):
        """
        Ensure the new username is not already taken by another account.
        Excludes the requesting user from the uniqueness check.
        """
        value = value.strip()
        requesting_user = self.instance

        if User.objects.filter(username__iexact=value).exclude(pk=requesting_user.pk).exists():
            raise serializers.ValidationError("This username is already taken.")

        return value
    
class AvatarUploadSerializer(serializers.ModelSerializer):
    """
    Handles avatar uploads.

    Accepts:
      avatar=<image file>

    Only image files are allowed.
    """

    class Meta:
        model = User
        fields = ("avatar",)

    def validate_avatar(self, value):
        if not value:
            raise serializers.ValidationError(
                "Please upload an image."
            )

        if not value.content_type.startswith("image/"):
            raise serializers.ValidationError(
                "Only image files are allowed."
            )

        return value


# ---------------------------------------------------------------------------
# ChangePasswordSerializer
# ---------------------------------------------------------------------------

class ChangePasswordSerializer(serializers.Serializer):
    """
    Validates a password-change request.

    - current_password is accepted here but verified in the view against
      request.user.check_password() so the hashed comparison happens
      against the live database value.
    - new_password runs through Django's full password validator suite.
    - confirm_password must equal new_password.
    """

    current_password = serializers.CharField(
        required=True,
        write_only=True,
        style={"input_type": "password"},
    )
    new_password = serializers.CharField(
        required=True,
        write_only=True,
        validators=[validate_password],
        style={"input_type": "password"},
    )
    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        style={"input_type": "password"},
    )

    def validate(self, attrs):
        """Confirm the two new-password fields are identical."""
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "New passwords do not match."}
            )
        return attrs

    def validate_new_password(self, value):
        """Prevent the user from re-using their current password."""
        # self.context["request"] is injected by the view.
        request = self.context.get("request")
        if request and request.user.check_password(value):
            raise serializers.ValidationError(
                "New password must be different from the current password."
            )
        return value
    
    # ---------------------------------------------------------------------------
# ForgotPasswordSerializer
# ---------------------------------------------------------------------------

class ForgotPasswordSerializer(serializers.Serializer):
    """
    Validates a password-reset request.

    For security reasons this serializer only validates
    that the email is well-formed.

    The view can decide whether to reveal account existence
    or always return a generic success message.
    """

    email = serializers.EmailField(required=True)

    def validate_email(self, value):
        return value.strip().lower()
    
    # ---------------------------------------------------------------------------
# ResetPasswordSerializer
# ---------------------------------------------------------------------------

class ResetPasswordSerializer(serializers.Serializer):
    """
    Validates a password reset submission.

    Token verification is handled by the view.
    """

    token = serializers.CharField(required=True)

    new_password = serializers.CharField(
        required=True,
        write_only=True,
        validators=[validate_password],
        style={"input_type": "password"},
    )

    confirm_password = serializers.CharField(
        required=True,
        write_only=True,
        style={"input_type": "password"},
    )

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )

        return attrs
    
