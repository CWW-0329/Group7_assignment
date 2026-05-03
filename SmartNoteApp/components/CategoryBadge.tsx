// Small visual label for the note category.
// Example: Personal, Study, Work, Ideas, Uncategorized.

import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

// Small label that shows a note category.
const CategoryBadge = ({category}: {category: string}) => {
  return (
    <View style={styles.badge}>
      <Text style={styles.text}>{category}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0E7FF',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
  },
  text: {
    color: '#3730A3',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default CategoryBadge;
