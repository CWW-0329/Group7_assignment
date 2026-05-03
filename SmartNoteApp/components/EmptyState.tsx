// Reusable message shown when a list has no data.
// Example: when there are no notes, or when search/filter returns nothing.

import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

// Message shown when there is no data.
// The message text is passed from the screen that uses it.
const EmptyState = ({message}: {message: string}) => {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>📝</Text>
      <Text style={styles.message}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  icon: {
    fontSize: 42,
    marginBottom: 10,
  },
  message: {
    color: '#6B7280',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default EmptyState;
