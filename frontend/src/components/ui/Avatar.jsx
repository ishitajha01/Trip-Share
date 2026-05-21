import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme/colors";
import { typography } from "../../theme/typography";

const SIZES = {
  small: 32,
  medium: 40,
  large: 64,
};

/**
 * Circular avatar with image or initials fallback.
 * @param {string} uri - Optional image URI
 * @param {string} initials - Fallback text when no image (e.g. "JD")
 * @param {'small' | 'medium' | 'large'} size - Avatar diameter
 * @param {boolean} showOnlineIndicator - Green dot for active status
 */
export default function Avatar({
  uri,
  initials = "?",
  size = "medium",
  showOnlineIndicator = false,
}) {
  const dimension = SIZES[size] || SIZES.medium;
  const fontSize =
    size === "small"
      ? typography.sizes.xs
      : size === "large"
        ? typography.sizes.lg
        : typography.sizes.sm;

  return (
    <View style={[styles.wrapper, { width: dimension, height: dimension }]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            styles.image,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize }]}>
            {initials.slice(0, 2).toUpperCase()}
          </Text>
        </View>
      )}
      {showOnlineIndicator ? (
        <View
          style={[
            styles.indicator,
            {
              width: dimension * 0.25,
              height: dimension * 0.25,
              borderRadius: dimension * 0.125,
              right: 0,
              bottom: 0,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "relative",
  },
  image: {
    backgroundColor: colors.gray200,
  },
  fallback: {
    backgroundColor: colors.gray200,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: colors.textSecondary,
    fontWeight: typography.weights.semibold,
  },
  indicator: {
    position: "absolute",
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.white,
  },
});
