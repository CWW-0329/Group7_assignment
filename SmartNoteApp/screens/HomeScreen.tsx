// Main screen for viewing notes saved in local SQLite.
// User can search notes by title/content.
// User can filter notes by category using category buttons.
// User taps a note card to open details.
// User taps the npm react-native-floating-action + button to create a new note.

import React, {useCallback, useState} from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import type {StackScreenProps} from '@react-navigation/stack';
import {NoteStackParamList} from '../types/NavigationTypes';
import {Note} from '../types/Note';
import {getAllNotes, getCategoryNames, initDatabase} from '../database/db-service';
import NoteCard from '../components/NoteCard';
import EmptyState from '../components/EmptyState';
import {FloatingAction} from 'react-native-floating-action';

type Props = StackScreenProps<NoteStackParamList, 'NotesHome'>;

const ALL_CATEGORY = 'ALL';

const HomeScreen = ({navigation}: Props) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [categories, setCategories] = useState<string[]>([ALL_CATEGORY]);
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORY);
  const [search, setSearch] = useState('');

  // Load notes and category names from SQLite.
  // This function refreshes the note list based on current search text and selected category.
  const loadNotes = async () => {
    await initDatabase();

    const categoryNames = await getCategoryNames();
    const chipList = [ALL_CATEGORY, ...categoryNames];
    setCategories(chipList);

    // If a selected category was deleted, reset filter back to ALL.
    const activeCategory =
      selectedCategory === ALL_CATEGORY || categoryNames.includes(selectedCategory)
        ? selectedCategory
        : ALL_CATEGORY;

    if (activeCategory !== selectedCategory) {
      setSelectedCategory(ALL_CATEGORY);
    }

    const result = await getAllNotes(search, activeCategory);
    setNotes(result);
  };

  // useFocusEffect runs when this screen becomes active again.
  // This keeps the list updated after adding, editing, or deleting notes.
  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [search, selectedCategory]),
  );

  return (
    <View style={styles.container}>
      {/* Search only checks note title and content. */}
      <TextInput
        style={styles.search}
        placeholder="Search notes by title or content"
        placeholderTextColor="#9CA3AF"
        value={search}
        onChangeText={setSearch}
      />

      {/* Category buttons stay fixed below the search bar. */}
      <View style={styles.categoryBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryRow}>
          {categories.map(category => {
            const isSelected = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                activeOpacity={0.75}
                style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
                onPress={() => setSelectedCategory(category)}>
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextSelected,
                  ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        style={styles.notesList}
        data={notes}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <EmptyState message="No notes found. Tap + to add your first note." />
        }
        renderItem={({item}) => (
          <NoteCard
            note={item}
            onPress={() => navigation.navigate('NoteDetail', {id: item.id || 0})}
          />
        )}
      />
      {/*
        FloatingAction is used directly here because this screen only needs one main + button.
        Pressing this button opens the Add Note screen.
      */}
      <FloatingAction
        actions={[]}
        color="#2563EB"
        showBackground={false}
        floatingIcon={<Text style={styles.fabLabel}>+</Text>}
        onPressMain={() => navigation.navigate('AddNote')}
        buttonSize={62}
        position="right"
        distanceToEdge={{vertical: 22, horizontal: 22}}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    padding: 16,
  },
  search: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#111827',
  },
  categoryBarWrapper: {
    height: 64,
    flexShrink: 0,
    justifyContent: 'center',
  },
  categoryScroll: {
    flexGrow: 0,
  },
  categoryRow: {
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: 'center',
  },
  categoryChip: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    minHeight: 42,
    justifyContent: 'center',
  },
  categoryChipSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#DBEAFE',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4B5563',
  },
  categoryChipTextSelected: {
    color: '#1D4ED8',
  },
  notesList: {
    flex: 1,
  },
  list: {
    paddingBottom: 100,
    flexGrow: 1,
  },
  fabLabel: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default HomeScreen;
