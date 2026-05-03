// Simple information screen shown from the Drawer menu.
// It explains the purpose and main features of the app.

import React from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';

const AboutScreen = () => {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>About Smart Note App</Text>
        <Text style={styles.paragraph}>
          Smart Note App is a React Native Android note-taking app. Users can create, view, edit, delete, search and filter notes.
        </Text>
        <Text style={styles.paragraph}>
          The app demonstrates Stack, Tab and Drawer navigation, reusable components, local SQLite data persistence and Web-based REST API cloud connectivity.
        </Text>
        <Text style={styles.paragraph}>
          Notes are saved locally first. During cloud sync, note data is sent to a Node.js Express API server and saved in a server-side SQLite database.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  card: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 18,
    borderRadius: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 15,
    color: '#4B5563',
    lineHeight: 23,
    marginBottom: 12,
  },
});

export default AboutScreen;
