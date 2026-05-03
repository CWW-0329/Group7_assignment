// Reusable button component used throughout the app.
// The theme value controls the colour, such as primary, success, danger, secondary, or light.

import React from 'react';
import {StyleSheet, Text, TouchableOpacity, ViewStyle} from 'react-native';

type Props = {
  title: string;
  onPress: () => void;
  theme?: 'primary' | 'success' | 'danger' | 'secondary' | 'light';
  style?: ViewStyle;
};

// Reusable button used across the app.
// The theme prop changes the button colour without rewriting styles on every screen.
const AppButton = ({title, onPress, theme = 'primary', style}: Props) => {
  const isLightButton = theme === 'light';

  return (
    <TouchableOpacity style={[styles.button, styles[theme], style]} onPress={onPress}>
      <Text style={[styles.text, isLightButton && styles.darkText]}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 6,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  darkText: {
    color: '#111827',
  },
  primary: {
    backgroundColor: '#2563EB',
  },
  success: {
    backgroundColor: '#16A34A',
  },
  danger: {
    backgroundColor: '#DC2626',
  },
  secondary: {
    backgroundColor: '#6B7280',
  },
  light: {
    backgroundColor: '#E5E7EB',
  },
});

export default AppButton;
