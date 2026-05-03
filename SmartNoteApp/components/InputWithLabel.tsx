// Reusable input field with a label above it.
// This is used for note title, note content, and other form inputs.
// It keeps all text input design consistent across the app.

import React from 'react';
import {StyleSheet, Text, TextInput, TextInputProps, View} from 'react-native';

type Props = TextInputProps & {
  label: string;
};

// Reusable input with a label above it.
const InputWithLabel = ({label, style, ...props}: Props) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, style]}
        placeholderTextColor="#9CA3AF"
        {...props}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#111827',
  },
});

export default InputWithLabel;
