import React, { useState } from "react";
import { register } from "../../services/auth/authService";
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

import { useDispatch } from "react-redux";

import {
  loginSuccess,
  setAuthError,
} from "../../store/authSlice";

import Button from "../../components/ui/Button";
import { colors } from "../../theme/colors";
import { radius } from "../../theme/radius";
import { shadows } from "../../theme/shadows";
import { spacing } from "../../theme/spacing";
import { typography } from "../../theme/typography";

// ─── Sub-components ──────────────────────────────────────────────────────────

/**
 * Themed input field with optional left icon and right action.
 * Mirrors the AuthInput used in LoginScreen — extract to a shared
 * component (e.g. components/ui/AuthInput.jsx) once more auth
 * screens are built.
 */
function AuthInput({
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "sentences",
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
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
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

/**
 * Eye-toggle button used in password fields.
 */
function EyeToggle({ visible, onToggle }) {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={8}
      accessibilityLabel={visible ? "Hide password" : "Show password"}
    >
      {/* Replace with vector icon when icon library is added */}
      <Text style={styles.inputIcon}>{visible ? "👁️" : "🙈"}</Text>
    </Pressable>
  );
}

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * RegisterScreen
 *
 * Static/mock registration form. No API or validation logic yet.
 *
 * @param {object} navigation - React Navigation prop
 */
export default function RegisterScreen({ navigation, setIsLoggedIn, }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [error, setError] = useState("");
  const dispatch = useDispatch();

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleBack = () => {
    navigation.goBack();
  };

  const handleRegister = async () => {
    try {
      setError("");

      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      const data = await register(
        username,
        email,
        password,
        confirmPassword
      );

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

  const handleLoginNav = () => {
    navigation.navigate("Login");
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

          {/* ── Back button ── */}
          <Pressable
            onPress={handleBack}
            style={styles.backBtn}
            hitSlop={8}
            accessibilityLabel="Go back"
          >
            <Text style={styles.backIcon}>←</Text>
          </Pressable>

          {/* ── Heading ── */}
          <View style={styles.header}>
            <Text style={styles.heading}>Create Account</Text>
            <Text style={styles.subheading}>
              Sign up to start planning trips
            </Text>
          </View>

          {/* ── Form ── */}
          <View style={styles.form}>

            {/* Username */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Username</Text>
              <AuthInput
                placeholder="e.g. johndoe"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoComplete="username"
                leftIcon="👤"
              />
            </View>

            {/* Email */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email</Text>
              <AuthInput
                placeholder="john.doe@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon="✉️"
              />
            </View>

            {/* Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Password</Text>
              <AuthInput
                placeholder="Create a password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!passwordVisible}
                autoCapitalize="none"
                autoComplete="new-password"
                leftIcon="🔒"
                rightAction={
                  <EyeToggle
                    visible={passwordVisible}
                    onToggle={() => setPasswordVisible((v) => !v)}
                  />
                }
              />
            </View>

            {/* Confirm Password */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Confirm Password</Text>
              <AuthInput
                placeholder="Repeat your password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!confirmVisible}
                autoCapitalize="none"
                autoComplete="new-password"
                leftIcon="🔒"
                rightAction={
                  <EyeToggle
                    visible={confirmVisible}
                    onToggle={() => setConfirmVisible((v) => !v)}
                  />
                }
              />
            </View>

          </View>

          {/* ── Register CTA ── */
            error ? (
              <Text style={styles.errorText}>
                {error}
              </Text>
            ) : null
          }
          <Button
            title="Create Account"
            variant="primary"
            onPress={handleRegister}
          />

          {/* ── Login footer ── */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Pressable onPress={handleLoginNav} hitSlop={8}>
              <Text style={styles.footerLink}>Login</Text>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },

  // Back button
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  backIcon: {
    fontSize: typography.sizes.xl,         // 20
    color: colors.textPrimary,
  },

  // Heading
  header: {
    marginBottom: spacing.xxxl,
  },
  heading: {
    fontSize: typography.sizes.xxxl,       // 28
    fontWeight: typography.weights.bold,   // "700"
    color: colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: spacing.xs,
  },
  subheading: {
    fontSize: typography.sizes.md,             // 16
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
  },

  // Form
  form: {
    gap: spacing.lg,                       // 16 between field groups
    marginBottom: spacing.lg,
  },
  fieldGroup: {
    gap: spacing.xs,                       // 4 between label and input
  },
  fieldLabel: {
    fontSize: typography.sizes.sm,         // 14
    fontWeight: typography.weights.medium, // "500"
    color: colors.textPrimary,
    marginLeft: spacing.xs,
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
    fontSize: typography.sizes.md,         // 16
    color: colors.textMuted,
  },
  inputField: {
    flex: 1,
    height: INPUT_HEIGHT,
    fontSize: typography.sizes.md,         // 16
    fontWeight: typography.weights.regular,
    color: colors.textPrimary,
    includeFontPadding: false,
  },

  // Footer
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xxl,
  },
  footerText: {
    fontSize: typography.sizes.sm,         // 14
    color: colors.textSecondary,
  },
  footerLink: {
    fontSize: typography.sizes.sm,         // 14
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