import React, { useState } from "react";
import { login, guestLogin } from "../../services/auth/authService";
//import { continueAsGuest } from "../../mock/auth/mockGuestService";
import { saveAuthUser, saveTokens } from "../../services/auth/authStorage";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import Button from "../../components/ui/Button";
import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

import { useDispatch } from "react-redux";
import {
  loginSuccess,
  setAuthError,
} from "../../store/authSlice";


// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * Themed text-field with an optional left icon slot and right action slot.
 * Intentionally local to this screen so it can accommodate the icon layout
 * without modifying the shared Input component.
 */
function AuthInput({
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "none",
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
      {/* Left icon slot */}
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
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />

      {/* Right action slot */}
      {rightAction && (
        <View style={styles.inputIconRight}>{rightAction}</View>
      )}
    </View>
  );
}

/**
 * Horizontal divider with centred label — used for the "or" separator.
 */
function OrDivider() {
  return (
    <View style={styles.dividerRow}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerLabel}>or</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * LoginScreen
 *
 * Static/mock auth screen. No real API calls yet.
 *
 * @param {object} navigation - React Navigation prop
 */
export default function LoginScreen({
  navigation,
  setIsLoggedIn,
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const dispatch = useDispatch();

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleLogin = async () => {
    try {
      setError("");

      const data = await login(email, password);

      console.log("LOGIN RESPONSE:", data);


      await saveTokens(
        data.access,
        data.refresh
      );

      await saveAuthUser(data.user);

      dispatch(loginSuccess(data.user));

    } catch (err) {
      dispatch(setAuthError(err.message));

      setError(err.message);
    }
  };

  const handleGuestLogin = async () => {
    try {
      const data = await guestLogin();

      await saveTokens(
        data.access,
        data.refresh
      );

      await saveAuthUser(data.user);

      dispatch(loginSuccess(data.user));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSignUp = () => {
    navigation.navigate("Register");
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer>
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
            <Text style={styles.heading}>Welcome Back!</Text>
            <Text style={styles.subheading}>Login to continue</Text>
          </View>

          {/* ── Form ── */}
          <View style={styles.form}>

            {/* Email */}
            <AuthInput
              placeholder="john.doe@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoComplete="email"
              leftIcon="✉️"
            />

            {/* Password */}
            <AuthInput
              placeholder="••••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!passwordVisible}
              autoComplete="password"
              leftIcon="🔒"
              rightAction={
                <Pressable
                  onPress={() => setPasswordVisible((v) => !v)}
                  hitSlop={8}
                  accessibilityLabel={
                    passwordVisible ? "Hide password" : "Show password"
                  }
                >
                  {/* Replace with an icon library glyph when available */}
                  <Text style={styles.inputIcon}>
                    {passwordVisible ? "👁️" : "🙈"}
                  </Text>
                </Pressable>
              }
            />

            {/* Forgot password */}
            <Pressable
              style={styles.forgotWrapper}
              onPress={() => navigation.navigate("ForgotPassword")}
              hitSlop={8}
            >
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </Pressable>
          </View>

          {/* ── Primary CTA ── */
            error ? (
              <Text style={styles.errorText}>
                {error}
              </Text>
            ) : null
          }
          <Button
            title="Login"
            variant="primary"
            onPress={handleLogin}
          />

          {/* ── Divider ── */}
          <OrDivider />

          {/* ── Guest CTA ── */}
          <Button
            title="Continue as Guest"
            variant="secondary"
            onPress={handleGuestLogin}
          />

          {/* ── Sign-up footer ── */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <Pressable onPress={handleSignUp} hitSlop={8}>
              <Text style={styles.footerLink}>Sign Up</Text>
            </Pressable>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const INPUT_HEIGHT = 52;

const styles = StyleSheet.create({
  // Layout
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
    fontSize: typography.sizes.xxxl,      // 28
    fontWeight: typography.weights.bold,  // "700"
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: spacing.xs,
  },
  subheading: {
    fontSize: typography.sizes.md,           // 16
    fontWeight: typography.weights.regular,  // "400"
    color: colors.textSecondary,
  },

  // Form
  form: {
    gap: spacing.md,                        // 12 between fields
    marginBottom: spacing.lg,
  },

  // Input
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: INPUT_HEIGHT,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,              // 12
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
    fontSize: typography.sizes.md,         // 16 — swap for vector icon later
    color: colors.textMuted,
  },
  inputField: {
    flex: 1,
    height: INPUT_HEIGHT,
    fontSize: typography.sizes.md,         // 16
    fontWeight: typography.weights.regular,
    color: colors.textPrimary,
    // Remove default Android underline
    includeFontPadding: false,
  },

  // Forgot password
  forgotWrapper: {
    alignSelf: "flex-end",
    marginTop: -spacing.xs,               // pull up slightly below password field
  },
  forgotText: {
    fontSize: typography.sizes.sm,        // 14
    fontWeight: typography.weights.medium,
    color: colors.primary,
  },

  // Divider
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerLabel: {
    marginHorizontal: spacing.md,
    fontSize: typography.sizes.sm,        // 14
    fontWeight: typography.weights.regular,
    color: colors.textMuted,
  },

  // Footer
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xxl,
  },
  footerText: {
    fontSize: typography.sizes.sm,        // 14
    color: colors.textSecondary,
  },
  footerLink: {
    fontSize: typography.sizes.sm,        // 14
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  errorText: {
    color: "#FF3B30",
    fontSize: typography.sizes.sm,
    marginBottom: spacing.md,
    textAlign: "center",
  },
});