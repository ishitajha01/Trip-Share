import React, { useEffect, useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { updateProfile } from "../../store/authSlice";
import { changePassword } from "../../mock/auth/mockAuthService";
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
} from "react-native";

import Button          from "../../components/ui/Button";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import { colors }      from "../../theme/colors";
import { radius }      from "../../theme/radius";
import { shadows }     from "../../theme/shadows";
import { spacing }     from "../../theme/spacing";
import { typography }  from "../../theme/typography";

// ─── Constants ────────────────────────────────────────────────────────────────

const INPUT_HEIGHT  = 52;
const FADE_DURATION = 300;


// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * PasswordField
 *
 * Labelled password input with an inline visibility toggle.
 * Mirrors the AuthInput pattern used across LoginScreen, ForgotPasswordScreen,
 * and EditProfileScreen — kept local so this screen is self-contained.
 *
 * Props:
 *   label          {string}   — field label rendered above the input
 *   value          {string}   — controlled value
 *   onChangeText   {function} — change handler
 *   placeholder    {string}   — placeholder text
 *   error          {string}   — inline validation message (empty = hidden)
 *   autoComplete   {string}   — forwarded to TextInput
 */
function PasswordField({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  autoComplete = "password",
}) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.fieldGroup}>

      {/* Label */}
      <Text style={styles.fieldLabel}>{label}</Text>

      {/* Input shell */}
      <View
        style={[
          styles.inputContainer,
          focused && styles.inputContainerFocused,
          !!error && styles.inputContainerError,
        ]}
      >
        {/* Left icon */}
        <View style={styles.inputIconLeft}>
          <Text style={styles.inputIcon}>🔒</Text>
        </View>

        {/* Text field */}
        <TextInput
          style={styles.inputField}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />

        {/* Visibility toggle */}
        <Pressable
          onPress={() => setVisible((v) => !v)}
          style={styles.inputIconRight}
          hitSlop={8}
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          accessibilityRole="button"
        >
          <Text style={styles.inputIcon}>{visible ? "👁️" : "🙈"}</Text>
        </Pressable>
      </View>

      {/* Inline error */}
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}

    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * ChangePasswordScreen
 *
 * Allows an authenticated user to update their account password.
 *
 * Navigation context:
 *   Profile → Account Settings → Change Password
 *
 * Fields:
 *   - Current Password  (required)
 *   - New Password      (required, min 8 chars, ≠ current)
 *   - Confirm Password  (required, must match new)
 *
 * On success:
 *   Shows a confirmation alert, clears all fields, then returns to
 *   AccountSettingsScreen via navigation.goBack().
 *
 * TODO: Connect to real backend once endpoint is available:
 *
 *   POST /api/profile/change-password/
 *
 *   Request body:
 *     {
 *       "current_password":  "<string>",
 *       "new_password":      "<string>",
 *       "confirm_password":  "<string>"
 *     }
 *
 *   Success response (200):
 *     { "message": "Password updated successfully" }
 *
 *   Error responses to handle:
 *     400 — current_password incorrect  → surface under current password field
 *     400 — validation errors           → surface under relevant fields
 *     401 — token expired               → redirect to Login
 */
export default function ChangePasswordScreen({ navigation }) {

    const dispatch = useDispatch();

const currentUser = useSelector(
  (state) => state.auth.user
);

  // ── Field state ───────────────────────────────────────────────────────────
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword,     setNewPassword]     = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // ── Validation errors (keyed by field) ────────────────────────────────────
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);

  // ── Fade animation — same pattern as AccountSettingsScreen ────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue:         1,
      duration:        FADE_DURATION,
      useNativeDriver: true,
    }).start();
  }, []);

  const fadeOutThen = (callback) => {
    Animated.timing(fadeAnim, {
      toValue:         0,
      duration:        250,
      useNativeDriver: true,
    }).start(callback);
  };

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Clears all three fields after a successful update. */
  const clearFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  // ── Validation ────────────────────────────────────────────────────────────

  /**
   * Runs all field rules and populates the `errors` object.
   * Returns true only when every rule passes.
   */
  const validate = () => {
    const next = {};

    if (!currentPassword.trim()) {
      next.currentPassword = "Current password is required.";
    }

    if (currentPassword !== currentUser?.password) {
  next.currentPassword = "Current password is incorrect.";
}

    if (!newPassword) {
      next.newPassword = "New password is required.";
    } else if (newPassword.length < 8) {
      next.newPassword = "New password must be at least 8 characters.";
    } else if (newPassword === currentPassword) {
      next.newPassword = "New password cannot be the same as your current password.";
    }

    if (!confirmPassword) {
      next.confirmPassword = "Please confirm your new password.";
    } else if (confirmPassword !== newPassword) {
      next.confirmPassword = "Passwords do not match.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBack = () => {
  navigation.goBack();
};
  /**
   * handleUpdatePassword
   *
   * 1. Validates all fields client-side.
   * 2. Simulates an API call (mock delay).
   * 3. Clears fields and navigates back on success.
   *
   * TODO: Replace the mock delay with a real API call:
   *
   *   import { changePassword } from "../../services/auth/authService";
   *
   *   await changePassword({
   *     current_password:  currentPassword,
   *     new_password:      newPassword,
   *     confirm_password:  confirmPassword,
   *   });
   *
   *   Surface any 400-level error messages from the response body
   *   into the relevant field inside the catch block.
   */
  const handleUpdatePassword = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      // TODO: replace with real API call (see JSDoc above)
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const updatedUser = changePassword(
      currentUser.id,
      newPassword
    );

    dispatch(updateProfile(updatedUser));


      clearFields();
      setErrors({});

      Alert.alert(
        "Password Updated",
        "Your password has been updated successfully.",
        [{ text: "OK", onPress: () => navigation.goBack(), }],
      );
    } catch (err) {
      // TODO: parse err.response.data and surface field-level messages,
      //       e.g. setErrors({ currentPassword: "Current password is incorrect." })
      Alert.alert(
        "Update Failed",
        err?.message ?? "Unable to update password. Please try again.",
      );
    } finally {
      setLoading(false);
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
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </Pressable>

            {/* ── Page heading ── */}
            <View style={styles.header}>
              <Text style={styles.heading}>Change Password</Text>
              <Text style={styles.subheading}>
                Update your account password.
              </Text>
            </View>

            {/* ── Form card ── */}
            <View style={styles.card}>

              <PasswordField
                label="Current Password"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                error={errors.currentPassword}
                autoComplete="current-password"
              />

              <View style={styles.cardDivider} />

              <PasswordField
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Create a new password"
                error={errors.newPassword}
                autoComplete="new-password"
              />

              <View style={styles.cardDivider} />

              <PasswordField
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat your new password"
                error={errors.confirmPassword}
                autoComplete="new-password"
              />

            </View>

            {/* ── Password rules hint ── */}
            <View style={styles.hintCard}>
              <Text style={styles.hintTitle}>Password requirements</Text>
              <Text style={styles.hintItem}>• At least 8 characters</Text>
              <Text style={styles.hintItem}>• Must differ from your current password</Text>
            </View>

            {/* ── Submit ── */}
            <Button
              title={loading ? "Updating…" : "Update Password"}
              variant="primary"
              onPress={handleUpdatePassword}
              disabled={loading}
            />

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
    flexGrow:          1,
    paddingHorizontal: spacing.lg,
    paddingTop:        spacing.xl,
    paddingBottom:     spacing.xxxl,
  },

  // ── Back button ───────────────────────────────────────────────────────────
  backBtn: {
    alignSelf:    "flex-start",
    marginBottom: spacing.xxl,
  },
  backBtnText: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.medium,
    color:      colors.primary,
  },

  // ── Page heading ──────────────────────────────────────────────────────────
  header: {
    marginBottom: spacing.xxl,
    gap:          spacing.xs,
  },
  heading: {
    fontSize:      typography.sizes.xxxl,
    fontWeight:    typography.weights.bold,
    color:         colors.textPrimary,
    letterSpacing: -0.4,
  },
  subheading: {
    fontSize:   typography.sizes.md,
    fontWeight: typography.weights.regular,
    color:      colors.textSecondary,
    lineHeight: typography.sizes.md * 1.5,
  },

  // ── Form card ─────────────────────────────────────────────────────────────
  card: {
    backgroundColor:   colors.surface,
    borderRadius:      radius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop:        spacing.lg,
    paddingBottom:     spacing.xl,
    marginBottom:      spacing.lg,
    ...shadows.md,
  },
  cardDivider: {
    height:          1,
    backgroundColor: colors.border,
    marginVertical:  spacing.lg,
  },

  // ── Field group ───────────────────────────────────────────────────────────
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize:     typography.sizes.sm,
    fontWeight:   typography.weights.semibold,
    color:        colors.textPrimary,
    marginBottom: spacing.xs,
  },
  fieldError: {
    fontSize:  typography.sizes.sm,
    color:     colors.error ?? "#FF3B30",
    marginTop: spacing.xs,
  },

  // ── Input shell ───────────────────────────────────────────────────────────
  inputContainer: {
    flexDirection:     "row",
    alignItems:        "center",
    height:            INPUT_HEIGHT,
    backgroundColor:   colors.surface,
    borderRadius:      radius.lg,
    borderWidth:       1,
    borderColor:       colors.border,
    paddingHorizontal: spacing.md,
    ...shadows.sm,
  },
  inputContainerFocused: {
    borderColor: colors.borderFocus,
  },
  inputContainerError: {
    borderColor: colors.error ?? "#FF3B30",
  },
  inputIconLeft: {
    marginRight: spacing.sm,
  },
  inputIconRight: {
    marginLeft: spacing.sm,
  },
  inputIcon: {
    fontSize: typography.sizes.md,
    color:    colors.textMuted,
  },
  inputField: {
    flex:               1,
    height:             INPUT_HEIGHT,
    fontSize:           typography.sizes.md,
    fontWeight:         typography.weights.regular,
    color:              colors.textPrimary,
    includeFontPadding: false,
  },

  // ── Password hint card ────────────────────────────────────────────────────
  hintCard: {
    backgroundColor:   colors.background ?? "#F5F7FA",
    borderRadius:      radius.lg,
    borderWidth:       1,
    borderColor:       colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical:   spacing.md,
    marginBottom:      spacing.xl,
    gap:               spacing.xs,
  },
  hintTitle: {
    fontSize:     typography.sizes.sm,
    fontWeight:   typography.weights.semibold,
    color:        colors.textSecondary,
    marginBottom: spacing.xs,
  },
  hintItem: {
    fontSize:   typography.sizes.sm,
    fontWeight: typography.weights.regular,
    color:      colors.textMuted,
    lineHeight: typography.sizes.sm * 1.6,
  },
});