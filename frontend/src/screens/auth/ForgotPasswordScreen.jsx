import React, { useEffect, useRef, useState } from "react";
import { Alert } from 'react-native';
import { requestPasswordReset } from '../../services/auth/authService';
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
import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * Mirrors the AuthInput used in LoginScreen / RegisterScreen.
 * Kept local so this screen remains self-contained.
 */
function AuthInput({
  placeholder,
  value,
  onChangeText,
  keyboardType = "default",
  autoCapitalize = "none",
  autoComplete,
  leftIcon,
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
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * ForgotPasswordScreen
 *
 * Accepts an email address and triggers a password-reset link.
 * No real API call yet — see handleSendResetLink TODO.
 */
export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ── Fade-in on mount ──────────────────────────────────────────────────────
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  // ── Fade-out helper (call before every navigation action) ─────────────────
  const fadeOutThen = (callback) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(callback);
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const isValidEmail = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  // ── Handler ───────────────────────────────────────────────────────────────

  /**
   * TODO: Replace the mock delay below with a real API call, e.g.:
   *   await authService.sendPasswordResetEmail(email.trim());
   * Then navigate on success or surface the error message.
   */
  const handleSendResetLink = async () => {
    setError("");

    if (!email.trim()) {
      setError("Email address is required.");
      return;
    }
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      Alert.alert('Check your email', 'If an account exists, a reset link has been sent.', [
        { text: 'OK', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      setError(err.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    fadeOutThen(() => navigation.navigate("Login"));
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
              onPress={handleBackToLogin}
              style={styles.backBtn}
              hitSlop={8}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backBtnText}>← Back</Text>
            </Pressable>

            {/* ── Heading ── */}
            <View style={styles.header}>
              <Text style={styles.heading}>Forgot Password</Text>
              <Text style={styles.subheading}>
                Enter your email address and we'll help you reset your password.
              </Text>
            </View>

            {/* ── Form ── */}
            <View style={styles.form}>
              <AuthInput
                placeholder="john.doe@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoComplete="email"
                leftIcon="✉️"
              />
            </View>

            {/* ── Inline error ── */}
            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}

            {/* ── Primary CTA ── */}
            <Button
              title={loading ? "Sending…" : "Send Reset Link"}
              variant="primary"
              onPress={handleSendResetLink}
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
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },

  // Back button
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: spacing.xxl,
  },
  backBtnText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
    color: colors.primary,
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
    gap: spacing.md,
    marginBottom: spacing.lg,
  },

  // Input — mirrors LoginScreen exactly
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

  // Error
  errorText: {
    color: colors.error ?? "#FF3B30",
    fontSize: typography.sizes.sm,
    marginBottom: spacing.md,
    textAlign: "center",
  },

});
