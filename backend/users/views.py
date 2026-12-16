from django.shortcuts import render

"""
users/views.py

API views for the TripShare authentication and profile module.

View responsibilities:
  - RegisterView        : Creates a new user account and returns JWT tokens.
  - LoginView           : Validates credentials and returns JWT tokens.
  - LogoutView          : Stateless logout; signals the frontend to clear tokens.
  - GuestLoginView      : Creates or retrieves a guest account and returns JWT tokens.
  - ProfileView         : Returns or partially updates the authenticated user's profile.
  - ChangePasswordView  : Verifies the current password and applies a new one.

All protected endpoints require a valid JWT access token in the
Authorization header:  Authorization: Bearer <access_token>
"""

import uuid
from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from urllib.parse import urlencode

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework import serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.parsers import MultiPartParser, FormParser

from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    ProfileSerializer,
    RegisterSerializer,
    UpdateProfileSerializer,
    AvatarUploadSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer,
)

User = get_user_model()

PREFERENCE_DEFAULTS = {
    'trip_invitations': True, 'trip_updates': True, 'location_alerts': True,
    'push_notifications': True, 'email_notifications': True,
    'public_profile': True, 'location_sharing': True,
}


class AccountSettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({**PREFERENCE_DEFAULTS, **request.user.preferences})

    def patch(self, request):
        serializer = serializers.DictField(child=serializers.BooleanField())
        values = serializer.run_validation(request.data)
        if set(values) - set(PREFERENCE_DEFAULTS):
            return Response({'detail': 'Unknown preference.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.preferences = {**request.user.preferences, **values}
        request.user.save(update_fields=['preferences'])
        return self.get(request)


class ChangeEmailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        class Input(serializers.Serializer):
            email = serializers.EmailField()
            password = serializers.CharField(write_only=True, trim_whitespace=False)
        serializer = Input(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data['password']):
            return Response({'detail': 'Incorrect password.'}, status=status.HTTP_400_BAD_REQUEST)
        email = serializer.validated_data['email'].strip().lower()
        if User.objects.filter(email__iexact=email).exclude(pk=request.user.pk).exists():
            return Response({'detail': 'Email is already in use.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.email = email
        request.user.save(update_fields=['email'])
        return Response(ProfileSerializer(request.user).data)


class DeleteAccountView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        password = request.data.get('password')
        if not isinstance(password, str) or not request.user.check_password(password):
            return Response({'detail': 'Incorrect password.'}, status=status.HTTP_400_BAD_REQUEST)
        request.user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _build_auth_response(user, http_status=status.HTTP_200_OK):
    """
    Generates a JWT token pair for `user` and returns a DRF Response
    containing the tokens alongside a concise user payload.

    Used by RegisterView, LoginView, and GuestLoginView to keep token
    generation logic in one place.
    """
    refresh = RefreshToken.for_user(user)

    payload = {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email if not user.is_guest else None,
            "avatar": user.avatar.url if user.avatar else None,
            "is_guest": user.is_guest,
        },
    }
    return Response(payload, status=http_status)


# ---------------------------------------------------------------------------
# RegisterView
# ---------------------------------------------------------------------------

class RegisterView(APIView):
    """
    POST /api/auth/register/

    Creates a new user account.

    - Open endpoint; no authentication required.
    - Delegates all field validation and user creation to RegisterSerializer.
    - On success, returns a JWT token pair alongside the new user's profile.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        return _build_auth_response(user, http_status=status.HTTP_201_CREATED)


# ---------------------------------------------------------------------------
# LoginView
# ---------------------------------------------------------------------------

class LoginView(APIView):
    """
    POST /api/auth/login/

    Authenticates an existing user by email and password.

    - Open endpoint; no authentication required.
    - LoginSerializer resolves and validates credentials, then surfaces the
      authenticated User instance via validated_data["user"].
    - On success, returns a JWT token pair alongside the user's profile.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        return _build_auth_response(user, http_status=status.HTTP_200_OK)


# ---------------------------------------------------------------------------
# LogoutView
# ---------------------------------------------------------------------------

class LogoutView(APIView):
    """
    POST /api/auth/logout/

    Stateless logout endpoint.

    - Requires a valid JWT access token (proves the caller is authenticated).
    - The frontend is responsible for discarding both the access and refresh
      tokens from local storage / secure storage on receipt of this response.

    TODO: Enable server-side refresh-token invalidation when the project is
          ready to use SimpleJWT's token blacklist:

          1. Add 'rest_framework_simplejwt.token_blacklist' to INSTALLED_APPS.
          2. Run: python manage.py migrate
          3. Replace the pass block below with:

               from rest_framework_simplejwt.tokens import RefreshToken
               from rest_framework_simplejwt.exceptions import TokenError

               refresh_token = request.data.get("refresh")
               if refresh_token:
                   try:
                       token = RefreshToken(refresh_token)
                       token.blacklist()
                   except TokenError:
                       pass  # Already blacklisted or invalid — treat as logged out.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        # Stateless logout — no server-side token invalidation at this stage.
        # See the TODO above for blacklist integration instructions.
        return Response(
            {"message": "Logout successful"},
            status=status.HTTP_200_OK,
        )


# ---------------------------------------------------------------------------
# GuestLoginView
# ---------------------------------------------------------------------------

class GuestLoginView(APIView):
    """
    POST /api/auth/guest/

    Creates or retrieves a guest user account and returns JWT tokens.

    Guest account rules:
      - is_guest=True flags the account as temporary.
      - A new guest is created on every call (each device session gets its
        own account). Adjust the get_or_create logic if your product requires
        persistent guest sessions tied to a device identifier.
      - Guest email is set to None (nullable); a unique placeholder is used
        internally to satisfy the unique constraint on the email field.
      - Guest accounts can be upgraded to full accounts later by setting
        is_guest=False and supplying a real email and password.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        # Generate a unique, non-colliding internal identifier for this guest.
        guest_uid = uuid.uuid4().hex[:10]
        guest_username = f"Guest_{guest_uid}"
        # Use an internal placeholder email that will never be exposed to the
        # frontend. The email field in the response is explicitly set to None.
        guest_email = f"guest_{guest_uid}@tripshare.internal"

        user = User.objects.create_user(
            username=guest_username,
            email=guest_email,
            password=uuid.uuid4().hex,       # Guest accounts have no password.
            is_guest=True,
        )

        return _build_auth_response(user, http_status=status.HTTP_200_OK)
    
    # ---------------------------------------------------------------------------
# ForgotPasswordView
# ---------------------------------------------------------------------------

class ForgotPasswordView(APIView):
    """
    POST /api/auth/forgot-password/

    Accepts an email address and initiates a password reset flow.

    MVP implementation:
      - Validates email format.
      - Checks whether the account exists.
      - Returns a generic success message.

    Future implementation:
      - Generate secure reset token.
      - Email reset link to user.
      - Store token expiry.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"]

        user = User.objects.filter(email__iexact=email, is_active=True, is_guest=False).first()
        if user and user.has_usable_password():
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = f'{uid}.{default_token_generator.make_token(user)}'
            link = f'{settings.PASSWORD_RESET_LINK_BASE}?{urlencode({"token": token})}'
            send_mail('Reset your TripShare password', f'Open this link to reset your password: {link}',
                      settings.DEFAULT_FROM_EMAIL, [user.email], fail_silently=False)

        return Response(
            {"message": "Password reset link sent"},
            status=status.HTTP_200_OK,
        )
    
    # ---------------------------------------------------------------------------
# ResetPasswordView
# ---------------------------------------------------------------------------

class ResetPasswordView(APIView):
    """
    POST /api/auth/reset-password/

    Completes a password reset using a reset token.

    MVP implementation:
      - Validates payload.
      - Returns success response.

    Future implementation:
      - Verify reset token.
      - Resolve associated user.
      - Set new password.
      - Expire token.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            uid, token = serializer.validated_data['token'].split('.', 1)
            user = User.objects.get(pk=force_str(urlsafe_base64_decode(uid)), is_active=True, is_guest=False)
            if not default_token_generator.check_token(user, token):
                raise ValueError('Invalid token')
        except (ValueError, TypeError, OverflowError, UnicodeDecodeError, User.DoesNotExist):
            return Response({'detail': 'Invalid or expired reset link.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(serializer.validated_data['new_password'], user)
        except ValidationError as exc:
            return Response({'new_password': exc.messages}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])

        return Response(
            {"message": "Password reset successful"},
            status=status.HTTP_200_OK,
        )


# ---------------------------------------------------------------------------
# ProfileView
# ---------------------------------------------------------------------------

class ProfileView(APIView):
    """
    GET  /api/profile/me/   — Returns the authenticated user's full profile.
    PATCH /api/profile/me/  — Partially updates the authenticated user's profile.

    Both methods require a valid JWT access token.

    GET  uses ProfileSerializer       (read-only; includes trips_created / trips_joined).
    PATCH uses UpdateProfileSerializer (write; partial=True so only sent fields are updated).
    """

    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = ProfileSerializer(request.user)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def patch(self, request):
        serializer = UpdateProfileSerializer(
            instance=request.user,
            data=request.data,
            partial=True,                    # Allow single-field updates.
            context={"request": request},    # Required for uniqueness exclusion.
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Return the full profile so the frontend stays in sync.
        response_serializer = ProfileSerializer(user)
        return Response(response_serializer.data, status=status.HTTP_200_OK)

class AvatarUploadView(APIView):
    """
    PATCH /api/profile/avatar/

    Upload or replace the authenticated user's avatar.

    Multipart form-data:

        avatar=<image>

    Returns updated profile data.
    """

    permission_classes = [IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def patch(self, request):
        serializer = AvatarUploadSerializer(
            instance=request.user,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            ProfileSerializer(request.user).data,
            status=status.HTTP_200_OK,
        )
    
    
# ---------------------------------------------------------------------------
# ChangePasswordView
# ---------------------------------------------------------------------------

class ChangePasswordView(APIView):
    """
    POST /api/profile/change-password/

    Allows an authenticated user to update their password.

    Flow:
      1. ChangePasswordSerializer validates field presence, new-password
         strength, confirm-password match, and same-password reuse.
      2. This view then verifies current_password against the stored hash
         using request.user.check_password() — kept here (not in the
         serializer) so the hash comparison happens against the live DB
         value at request time.
      3. set_password() hashes and stores the new password.
      4. save() persists the change without invalidating the current
         session (the frontend's existing access token remains valid
         until it naturally expires; issue a fresh token pair here if
         you prefer immediate re-authentication).
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        # Verify the caller actually knows their current password.
        current_password = serializer.validated_data["current_password"]
        if not request.user.check_password(current_password):
            return Response(
                {"current_password": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Apply and persist the new password.
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])

        return Response(
            {"message": "Password updated successfully"},
            status=status.HTTP_200_OK,
        )
