import React, { useEffect, useRef } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";

import Button from "../../components/ui/Button";
import ScreenContainer from "../../components/layouts/ScreenContainer";
import { colors }     from "../../theme/colors";
import { radius }     from "../../theme/radius";
import { shadows }    from "../../theme/shadows";
import { spacing }    from "../../theme/spacing";
import { typography } from "../../theme/typography";

// ─── Screen ──────────────────────────────────────────────────────────────────

/**
 * PasswordResetSuccessScreen
 *
 * Terminal step of the forgot-password flow.
 * Confirms the reset was successful and returns the user to Login.
 */
export default function PasswordResetSuccessScreen({ navigation }) {
  // ── Staggered fade + slide-up entrance ───────────────────────────────────
  const fadeAnim      = useRef(new Animated.Value(0)).current;
  const translateAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),
      Animated.timing(translateAnim, {
        toValue: 0,
        duration: 350,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // ── Handler ───────────────────────────────────────────────────────────────

  const handleReturnToLogin = () => {
    // Reset the auth stack back to Login, clearing the forgot-password flow
    // from the navigation history so Back cannot re-enter it.
    navigation.reset({
      index: 0,
      routes: [{ name: "Login" }],
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <ScreenContainer>
      <Animated.View
        style={[
          styles.container,
          {
            opacity: fadeAnim,
            transform: [{ translateY: translateAnim }],
          },
        ]}
      >

        {/* ── Success card ── */}
        <View style={styles.card}>

          {/* Icon */}
          <View style={styles.iconWrapper}>
            <Text style={styles.icon}>✓</Text>
          </View>

          {/* Copy */}
          <Text style={styles.heading}>Password Updated{"\n"}Successfully</Text>
          <Text style={styles.subheading}>
            Your password has been changed successfully.
          </Text>
        </View>

        {/* ── CTA ── */}
        <View style={styles.ctaWrapper}>
          <Button
            title="Return to Login"
            variant="primary"
            onPress={handleReturnToLogin}
          />
        </View>

      </Animated.View>
    </ScreenContainer>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    justifyContent: "center",
  },

  // Card
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xxl,
    alignItems: "center",
    ...shadows.md,
    marginBottom: spacing.xxxl,
  },

  // Success icon — mirrors LogoutOverlay in ProfileScreen
  iconWrapper: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: `${colors.success}18`,  // 10% tint of success green
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  icon: {
    fontSize: 36,
    color: colors.success,
  },

  // Copy
  heading: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: "center",
    letterSpacing: -0.3,
    marginBottom: spacing.sm,
    lineHeight: typography.sizes.xxl * 1.3,
  },
  subheading: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.regular,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: typography.sizes.md * 1.5,
  },

  // CTA
  ctaWrapper: {
    width: "100%",
  },
});