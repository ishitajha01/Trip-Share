from django.urls import path

from .views import (
    ProfileView,
    ChangePasswordView,
    AvatarUploadView,
    AccountSettingsView,
    ChangeEmailView,
    DeleteAccountView,
)

urlpatterns = [
    path("me/", ProfileView.as_view()),
    path(
        "change-password/",
        ChangePasswordView.as_view(),
    ),
    path(
    "avatar/",
    AvatarUploadView.as_view(),
),
    path('settings/', AccountSettingsView.as_view()),
    path('change-email/', ChangeEmailView.as_view()),
    path('delete-account/', DeleteAccountView.as_view()),
]
