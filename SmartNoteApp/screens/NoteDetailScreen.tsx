// This screen shows the full content of one note.
// User can open Edit Note or delete the note from here.
// Deleting a synced note stores its cloud_id for the next cloud sync.


import React, {useCallback, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {StackScreenProps} from '@react-navigation/stack';
import {NoteStackParamList} from '../types/NavigationTypes';
import {Note} from '../types/Note';
import {deleteNote, getNoteById} from '../database/db-service';
import AppButton from '../components/AppButton';
import CategoryBadge from '../components/CategoryBadge';

type Props = StackScreenProps<NoteStackParamList, 'NoteDetail'>;

const NoteDetailScreen = ({route, navigation}: Props) => {
  const [note, setNote] = useState<Note | null>(null);

  // Load full note details from SQLite.
  const loadNote = async () => {
    const result = await getNoteById(route.params.id);
    setNote(result);
  };

  useFocusEffect(
    useCallback(() => {
      loadNote();
    }, [route.params.id]),
  );

  // Ask before deleting a note.
  const confirmDelete = () => {
    Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(route.params.id);
          navigation.goBack();
        },
      },
    ]);
  };

  if (!note) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>Note not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.title}>{note.title}</Text>
          <Text style={note.synced ? styles.synced : styles.unsynced}>
            {note.synced ? 'Synced' : 'Not Synced'}
          </Text>
        </View>
        <CategoryBadge category={note.category} />
        <Text style={styles.date}>Created: {note.created_at ? new Date(note.created_at).toLocaleString() : '-'}</Text>
        <Text style={styles.date}>Updated: {note.updated_at ? new Date(note.updated_at).toLocaleString() : '-'}</Text>
        <Text style={styles.content}>{note.content}</Text>
        <AppButton title="Edit Note" onPress={() => navigation.navigate('EditNote', {id: route.params.id})} />
        <AppButton title="Delete Note" theme="danger" onPress={confirmDelete} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    fontSize: 16,
    color: '#6B7280',
  },
  card: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 18,
    borderRadius: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
    marginRight: 12,
  },
  content: {
    marginTop: 20,
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  date: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 8,
  },
  synced: {
    color: '#16A34A',
    fontWeight: '800',
  },
  unsynced: {
    color: '#D97706',
    fontWeight: '800',
  },
});

export default NoteDetailScreen;
