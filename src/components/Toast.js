import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const CONFIGS = {
  success: {
    bg: '#F0FDF4',
    border: '#22C55E',
    icon: 'checkmark-circle',
    iconColor: '#22C55E',
    textColor: '#166534',
  },
  error: {
    bg: '#FEF2F2',
    border: '#EF4444',
    icon: 'close-circle',
    iconColor: '#EF4444',
    textColor: '#991B1B',
  },
  info: {
    bg: '#EFF6FF',
    border: '#3B82F6',
    icon: 'information-circle',
    iconColor: '#3B82F6',
    textColor: '#1E40AF',
  },
  warning: {
    bg: '#FFFBEB',
    border: '#F59E0B',
    icon: 'warning',
    iconColor: '#F59E0B',
    textColor: '#92400E',
  },
};

export default function Toast({ type = 'info', message, onHide, duration = 3500 }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;
  const config = CONFIGS[type] || CONFIGS.info;

  useEffect(() => {
    // Ienāk
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();

    // Aiziet pēc duration
    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: -20, duration: 250, useNativeDriver: true }),
      ]).start(() => onHide && onHide());
    }, duration);

    return () => clearTimeout(timer);
  }, []);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: config.bg,
          borderLeftColor: config.border,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Ionicons name={config.icon} size={22} color={config.iconColor} style={{ marginRight: 10 }} />
      <Text style={[styles.text, { color: config.textColor }]}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    zIndex: 999,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 8,
  },
  text: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
});