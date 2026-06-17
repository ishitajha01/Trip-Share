import React, { useEffect, useRef, useState } from "react";
import {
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

import Button from "../../components/ui/Button";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import { colors }     from "../../theme/colors";
import { radius }     from "../../theme/radius";
import { shadows }    from "../../theme/shadows";
import { spacing }    from "../../theme/spacing";
import { typography } from "../../theme/typography";

// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * AuthInput with optional right-side action (password visibility toggle).
 * Identical contract to LoginScreen's local AuthInput.
 */
function AuthInput({
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  autoComplete,
  leftIcon,
  rightAction,
}) {
  const [focused, setFocused] = useState(false);

  return (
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
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {rightAction && (
        <View style={styles.inputIconRight}>{rightAction}</View>
      )}
    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * ResetPasswordScreen
 *
 * Accepts a new password + confirmation and applies the reset.
 * No real API call yet — see handleResetPassword TODO.
 *
 * Receives `route.params.email` from ForgotPasswordScreen so the real
 * API call can include the email / token context when ready.
 */
export default function ResetPasswordScreen({ navigation, route }) {
  const { email } = route.params ?? {};

  const [newPassword, setNewPassword]         = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newVisible, setNewVisible]           = useState(false);
  const [confirmVisible, setConfirmVisible]   = useState(false);
  const [errors, setErrors]                   = useState({});
  const [loading, setLoading]                 = useState(false);

  // ── Fade-in on mount ──────────────────────────────────────────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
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

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const next = {};
    if (!newPassword)                          next.newPassword = "New password is required.";
    else if (newPassword.length < 6)           next.newPassword = "Password must be at least 6 characters.";
    if (!confirmPassword)                      next.confirmPassword = "Please confirm your new password.";
    else if (newPassword !== confirmPassword)  next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // ── Handler ───────────────────────────────────────────────────────────────

  /**
   * TODO: Replace the mock delay below with a real API call, e.g.:
   *   await authService.resetPassword({ email, newPassword });
   * The `email` value (and any OTP / token) received via route.params
   * should be forwarded to the API here.
   */
  const handleResetPassword = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      // TODO: real API call goes here
      await new Promise((resolve) => setTimeout(resolve, 1000)); // mock delay

      fadeOutThen(() => {
        navigation.navigate("PasswordResetSuccess");
      });
    } catch (err) {
      setErrors({ general: err.message ?? "Something went wrong. Please try again." });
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

            {/* ── Heading ── */}
            <View style={styles.header}>
              <Text style={styles.heading}>Reset Password</Text>
              <Text style={styles.subheading}>
                Create a new password for your account.
              </Text>
            </View>

            {/* ── Form ── */}
            <View style={styles.form}>

              {/* New Password */}
              <View>
                <Text style={styles.fieldLabel}>New Password</Text>
                <AuthInput
                  placeholder="Create a password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!newVisible}
                  autoComplete="new-password"
                  leftIcon="🔒"
                  rightAction={
                    <Pressable
                      onPress={() => setNewVisible((v) => !v)}
                      hitSlop={8}
                      accessibilityLabel={newVisible ? "Hide password" : "Show password"}
                    >
                      <Text style={styles.inputIcon}>{newVisible ? "👁️" : "🙈"}</Text>
                    </Pressable>
                  }
                />
                {errors.newPassword ? (
                  <Text style={styles.fieldError}>{errors.newPassword}</Text>
                ) : null}
              </View>

              {/* Confirm Password */}
              <View>
                <Text style={styles.fieldLabel}>Confirm Password</Text>
                <AuthInput
                  placeholder="Repeat your password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry={!confirmVisible}
                  autoComplete="new-password"
                  leftIcon="🔒"
                  rightAction={
                    <Pressable
                      onPress={() => setConfirmVisible((v) => !v)}
                      hitSlop={8}
                      accessibilityLabel={confirmVisible ? "Hide password" : "Show password"}
                    >
                      <Text style={styles.inputIcon}>{confirmVisible ? "👁️" : "🙈"}</Text>
                    </Pressable>
                  }
                />
                {errors.confirmPassword ? (
                  <Text style={styles.fieldError}>{errors.confirmPassword}</Text>
                ) : null}
              </View>

            </View>

            {/* ── General error ── */}
            {errors.general ? (
              <Text style={styles.errorText}>{errors.general}</Text>
            ) : null}

            {/* ── Primary CTA ── */}
            <Button
              title={loading ? "Resetting…" : "Reset Password"}
              variant="primary"
              onPress={handleResetPassword}
              disabled={loading}
            />

          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const INPUT_HEIGHT = 52;

const styles = StyleSheet.create({
  animatedRoot: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
  },

  // Heading
  header: {
    marginBottom: spacing.xxxl,
  },
  heading: {
    fontSize: typography.sizes.xxxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: spacing.sm,
  },
  subheading: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    lineHeight: typography.sizes.md * 1.5,
  },

  // Form
  form: {
    gap: spacing.lg,
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  fieldError: {
    fontSize: typography.sizes.sm,
    color: colors.error ?? "#FF3B30",
    marginTop: spacing.xs,
  },

  // Input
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
  inputField: {
    flex: 1,
    height: INPUT_HEIGHT,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textPrimary,
    includeFontPadding: false,
  },

  // Errors
  errorText: {
    color: colors.error ?? "#FF3B30",
    fontSize: typography.sizes.sm,
    marginBottom: spacing.md,
    textAlign: "center",
  },
});