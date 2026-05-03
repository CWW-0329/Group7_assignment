// File purpose: Floating action button at bottom right for creating a new note.
// The comments in this file are kept simple for assignment demonstration.

import React from 'react';
import {StyleSheet, Text, TouchableOpacity, ViewStyle} from 'react-native';

type Props = {
  onPress: () => void;
  label?: string;
  style?: ViewStyle;
};

// Floating + button used to create a note.
const FloatingActionButton = ({onPress, label = '+', style}: Props) => {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      accessibilityLabel="Create a new note"
      style={[styles.button, style]}
      onPress={onPress}>
      <Text style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 22,
    bottom: 22,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '600',
  },
});

export default FloatingActionButton;
