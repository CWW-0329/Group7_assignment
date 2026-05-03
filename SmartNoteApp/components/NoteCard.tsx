// Reusable note preview card displayed on the Home screen.
// It shows the note title, short content preview, category, updated date, and sync status.
// Tapping the card opens the note detail screen.

import React from 'react';
import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {Note} from '../types/Note';
import CategoryBadge from './CategoryBadge';

type Props = {
  note: Note;
  onPress: () => void;
};

// Card used to preview one note in the list.
// It also shows whether the note has already been synced to cloud.
const NoteCard = ({note, onPress}: Props) => {
  // Convert the saved date into a readable date/time string.
  const dateText = note.updated_at ? new Date(note.updated_at).toLocaleString() : '';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress}>
      <View style={styles.headerRow}>
        <Text style={styles.title} numberOfLines={1}>{note.title}</Text>
        <Text style={note.synced ? styles.synced : styles.unsynced}>
          {note.synced ? 'Synced' : 'Local'}
        </Text>
      </View>
      <Text style={styles.content} numberOfLines={2}>{note.content}</Text>
      <CategoryBadge category={note.category} />
      <Text style={styles.date}>{dateText}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginRight: 8,
  },
  content: {
    color: '#4B5563',
    fontSize: 14,
    marginTop: 8,
    lineHeight: 20,
  },
  date: {
    color: '#9CA3AF',
    fontSize: 12,
    marginTop: 8,
  },
  synced: {
    fontSize: 11,
    color: '#16A34A',
    fontWeight: '700',
  },
  unsynced: {
    fontSize: 11,
    color: '#D97706',
    fontWeight: '700',
  },
});

export default NoteCard;
