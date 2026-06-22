import React, { useEffect, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { updateProfile } from "../../store/authSlice";
import { saveAuthUser } from "../../services/auth/authStorage";
import { updateUsername } from "../../services/auth/authService";
import * as ImagePicker from "expo-image-picker";
import { setAvatar } from "../../store/authSlice";
import { uploadAvatar } from "../../services/auth/authService";
import { SERVER_URL } from "../../services/auth/authService";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Image,
} from "react-native";

import Button from "../../components/ui/Button";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";


// ─── Constants ────────────────────────────────────────────────────────────────

const INPUT_HEIGHT = 52;
const AVATAR_SIZE = 96;
const FADE_DURATION = 300;


// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * Read-only field — same visual weight as AuthInput but non-interactive.
 * Communicates to the user that the value cannot be changed.
 */
function ReadOnlyField({ label, value, leftIcon }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputContainer, styles.inputContainerDisabled]}>
        {leftIcon && (
          <View style={styles.inputIconLeft}>
            <Text style={styles.inputIcon}>{leftIcon}</Text>
          </View>
        )}
        <Text style={styles.readOnlyText} numberOfLines={1}>
          {value}
        </Text>
        <View style={styles.inputIconRight}>
          <Text style={styles.lockIcon}>🔒</Text>
        </View>
      </View>
      <Text style={styles.fieldHint}>Email address cannot be changed.</Text>
    </View>
  );
}

/**
 * Editable field — matches AuthInput used across LoginScreen /
 * RegisterScreen / ForgotPasswordScreen exactly.
 */
function EditableField({ label, value, onChangeText, placeholder, leftIcon }) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View
        style={[
          styles.inputContainer,
          focused && styles.inputContainerFocused,
        ]}
      >
        {leftIcon && (
          <View style={styles.inputIconLeft}>
            <Text style={styles.inputIcon}>{leftIcon}</Text>
          </View>
        )}
        <TextInput
          style={styles.inputField}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="words"
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
    </View>
  );
}

/**
 * Circular avatar with initials fallback and a camera-icon overlay
 * in the bottom-right corner. Avatar upload is a future feature.
 */
function AvatarPicker({ initials, avatar, onCameraPress }) {
  console.log("AVATAR PROP:", avatar);
  console.log(
    "FULL AVATAR URL:",
    avatar?.startsWith("/media")
      ? `${SERVER_URL}${avatar}`
      : avatar
  );
  return (
    <View style={styles.avatarWrapper}>

      {/* Avatar circle */}
      {
        avatar ? (
          <Image
            source={{
              uri: avatar?.startsWith("/media")
                ? `${SERVER_URL}${avatar}`
                : avatar,
            }}
            style={styles.avatarCircle}
          />
        ) : (
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {initials}
            </Text>
          </View>
        )
      }

      {/* Camera overlay button */}
      <Pressable
        onPress={onCameraPress}
        style={({ pressed }) => [
          styles.cameraBtn,
          pressed && styles.cameraBtnPressed,
        ]}
        accessibilityLabel="Change avatar"
        accessibilityRole="button"
        hitSlop={6}
      >
        <Text style={styles.cameraIcon}>📷</Text>
      </Pressable>

    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * EditProfileScreen
 *
 * Allows the authenticated user to update their profile.
 *
 * Editable:   username
 * Read-only:  email
 * Not yet:    avatar upload (placeholder camera button shown)
 *
 * TODO: Replace handleSave placeholder with a real PATCH /api/profile/me/ call
 *       via authService (or the equivalent service layer) once the backend
 *       endpoint is integrated.
 */
export default function EditProfileScreen({ navigation }) {

  const dispatch = useDispatch();

  const user = useSelector(
    (state) => state.auth.user
  );

  const [username, setUsername] = useState(
    user?.username ?? ""
  );

  // ── Derived display values ────────────────────────────────────────────────
  const initials = username
    .split(" ")
    .map((word) => word[0] ?? "")
    .join("")
    .substring(0, 2)
    .toUpperCase() || "?";

  // ── Fade animation — same pattern as ForgotPasswordScreen ────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start();
  }, []);

  const fadeOutThen = (callback) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(callback);
  };

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBack = () => fadeOutThen(() => navigation.goBack());
  const handleCancel = () => fadeOutThen(() => navigation.goBack());

  const handleCameraPress = async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Please allow access to photos."
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled) {
      return;
    }

    const imageUri = result.assets[0].uri;

    try {
      const updatedUser =
        await uploadAvatar(imageUri);

      dispatch(
        updateProfile(updatedUser)
      );

      await saveAuthUser(updatedUser);

    } catch (err) {
      Alert.alert(
        "Upload Failed",
        err.message
      );
    }
  };


  const handleSave = async () => {
    if (!username.trim()) {
      Alert.alert(
        "Validation",
        "Username cannot be empty."
      );
      return;
    }

    try {
      const updatedUser =
        await updateUsername(
          username.trim()
        );

      dispatch(
        updateProfile(updatedUser)
      );

      await saveAuthUser(updatedUser);

      Alert.alert(
        "Success",
        "Profile updated successfully.",
        [

          {
            text: "OK",
            onPress: () => navigation.goBack(),
          },
        ]
      );

    } catch (err) {
      Alert.alert(
        "Update Failed",
        err.message
      );
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer>
      <Animated.View style={[styles.animatedRoot, { opacity: fadeAnim }]}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            {/* ── Back button ── */}
            <Pressable
              onPress={handleBack}
              style={styles.backBtn}
              hitSlop={8}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </Pressable>

            {/* ── Heading ── */}
            <View style={styles.header}>
              <Text style={styles.heading}>Edit Profile</Text>
              <Text style={styles.subheading}>
                Update your profile information.
              </Text>
            </View>

            {/* ── Avatar picker ── */}
            <View style={styles.avatarSection}>
              <AvatarPicker
                initials={username.substring(0, 1)}
                avatar={user?.avatar}
                onCameraPress={handleCameraPress}
              />
            </View>

            {/* ── Form card ── */}
            <View style={styles.card}>

              {/* Email — read-only */}
              <ReadOnlyField
                label="Email Address"
                value={user.email}
                leftIcon="✉️"
              />

              {/* Divider */}
              <View style={styles.cardDivider} />

              {/* Username — editable */}
              <EditableField
                label="Username"
                value={username}
                onChangeText={setUsername}
                placeholder="e.g. johndoe"
                leftIcon="👤"
              />

            </View>

            {/* ── Actions ── */}
            <View style={styles.actions}>
              <Button
                title="Save Changes"
                variant="primary"
                onPress={handleSave}
              />

              <Pressable
                onPress={handleCancel}
                style={styles.cancelBtn}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  // ── Root ──────────────────────────────────────────────────────────────────
  animatedRoot: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
  },

  // ── Back button ───────────────────────────────────────────────────────────
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: spacing.xxl,
  },
  backBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },

  // ── Heading ───────────────────────────────────────────────────────────────
  header: {
    marginBottom: spacing.xxl,
  },
  heading: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: spacing.xs,
  },
  subheading: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    lineHeight: typography.sizes.md * 1.5,
  },

  // ── Avatar ────────────────────────────────────────────────────────────────
  avatarSection: {
    alignItems: "center",
    marginBottom: spacing.xxl,
  },
  avatarWrapper: {
    position: "relative",
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
  },
  avatarCircle: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.md,
  },
  avatarInitials: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  // Camera button — bottom-right overlay
  cameraBtn: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    ...shadows.sm,
  },
  cameraBtnPressed: {
    opacity: 0.7,
  },
  cameraIcon: {
    fontSize: 14,
    lineHeight: 18,
  },

  // ── Card ──────────────────────────────────────────────────────────────────
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    marginBottom: spacing.xl,
    ...shadows.md,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },

  // ── Field group ───────────────────────────────────────────────────────────
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  fieldHint: {
    fontSize: typography.sizes.xs ?? 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },

  // ── Shared input shell ────────────────────────────────────────────────────
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: INPUT_HEIGHT,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  inputContainerFocused: {
    borderColor: colors.borderFocus,
  },
  inputContainerDisabled: {
    backgroundColor: colors.background ?? "#F5F5F5",
    borderColor: colors.border,
    opacity: 0.75,
  },
  inputIconLeft: {
    marginRight: spacing.sm,
  },
  inputIconRight: {
    marginLeft: spacing.sm,
  },
  inputIcon: {
    fontSize: typography.sizes.md,
    color: colors.textMuted,
  },
  lockIcon: {
    fontSize: typography.sizes.sm,
    color: colors.textMuted,
  },
  inputField: {
    flex: 1,
    height: INPUT_HEIGHT,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textPrimary,
    includeFontPadding: false,
  },
  readOnlyText: {
    flex: 1,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textMuted,
  },

  // ── Actions ───────────────────────────────────────────────────────────────
  actions: {
    gap: spacing.md,
  },
  cancelBtn: {
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  cancelBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    color: colors.textSecondary,
  },
});