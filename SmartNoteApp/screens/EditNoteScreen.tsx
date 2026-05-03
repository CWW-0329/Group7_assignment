// Screen used to edit an existing note.
// It loads note data from local SQLite using the note id from route params.
// It auto-saves changes after a short delay, so changes are not lost when user goes back.
// The Update Note button is still kept for visible manual confirmation.

import React, {useEffect, useRef, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {StackScreenProps} from '@react-navigation/stack';
import {Picker} from '@react-native-picker/picker';
import {NoteStackParamList} from '../types/NavigationTypes';
import {getCategoryNames, getNoteById, updateAutoSavedNote, updateNote} from '../database/db-service';
import InputWithLabel from '../components/InputWithLabel';
import AppButton from '../components/AppButton';

type Props = StackScreenProps<NoteStackParamList, 'EditNote'>;

// Wait briefly before auto-saving edited content.
const AUTO_SAVE_DELAY_MS = 700;

const EditNoteScreen = ({route, navigation}: Props) => {
  // Form values displayed in the edit screen.
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [autoSaveStatus, setAutoSaveStatus] = useState('Changes are saved automatically.');
  const [loaded, setLoaded] = useState(false);

  // Refs store latest form values for delayed auto-save.
  const titleRef = useRef('');
  const contentRef = useRef('');
  const categoryRef = useRef('');
  const userChangedRef = useRef(false);
  const isLeavingRef = useRef(false);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    categoryRef.current = category;
  }, [category]);

  // Load the selected note and the category list when the screen opens.
  // route.params.id tells the screen which note to edit.
  useEffect(() => {
    const loadData = async () => {
      const categoryResult = await getCategoryNames();
      const noteResult = await getNoteById(route.params.id);

      if (noteResult) {
        setTitle(noteResult.title);
        setContent(noteResult.content);
        setCategory(noteResult.category);
        titleRef.current = noteResult.title;
        contentRef.current = noteResult.content;
        categoryRef.current = noteResult.category;

        if (categoryResult.includes(noteResult.category)) {
          setCategories(categoryResult);
        } else {
          setCategories([noteResult.category, ...categoryResult]);
        }
      } else {
        setCategories(categoryResult);
        const defaultCategory = categoryResult[0] || 'Uncategorized';
        setCategory(defaultCategory);
        categoryRef.current = defaultCategory;
      }

      setLoaded(true);
    };

    loadData();
  }, [route.params.id]);

  // Build the object that will be saved to SQLite.
  // Both auto-save and manual update use this same payload format.
  const getDraftPayload = () => {
    return {
      title: titleRef.current,
      content: contentRef.current,
      category: categoryRef.current || categories[0] || 'Uncategorized',
    };
  };

  // Auto-save edited values to the same note.
  // This keeps changes even if user leaves without pressing Update.
  const autoSaveDraft = async () => {
    if (!loaded || !userChangedRef.current) {
      return;
    }

    setAutoSaveStatus('Auto saving...');
    await updateAutoSavedNote(route.params.id, getDraftPayload());
    setAutoSaveStatus(`Auto saved at ${new Date().toLocaleTimeString()}.`);
  };

  const handleTitleChange = (value: string) => {
    userChangedRef.current = true;
    setTitle(value);
  };

  const handleContentChange = (value: string) => {
    userChangedRef.current = true;
    setContent(value);
  };

  const handleCategoryChange = (value: string) => {
    userChangedRef.current = true;
    setCategory(value);
  };

  // Debounce edit auto-save so it does not save on every key press.
  useEffect(() => {
    if (!loaded || !userChangedRef.current) {
      return;
    }

    const timer = setTimeout(() => {
      autoSaveDraft().catch(error => {
        console.log('Auto save error:', error);
        setAutoSaveStatus('Auto save failed. Please try again.');
      });
    }, AUTO_SAVE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [title, content, category, loaded]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      if (!loaded || !userChangedRef.current || isLeavingRef.current) {
        return;
      }

      e.preventDefault();

      autoSaveDraft()
        .catch(error => {
          console.log('Auto save before leaving failed:', error);
        })
        .finally(() => {
          isLeavingRef.current = true;
          navigation.dispatch(e.data.action);
        });
    });

    return unsubscribe;
  }, [navigation, loaded, categories, route.params.id]);

  // Validate user input when Update is pressed.
  const validate = () => {
    if (title.trim().length === 0) {
      Alert.alert('Validation Error', 'Title cannot be empty.');
      return false;
    }
    if (content.trim().length === 0) {
      Alert.alert('Validation Error', 'Content cannot be empty.');
      return false;
    }
    if (category.trim().length === 0) {
      Alert.alert('Validation Error', 'Please select a category.');
      return false;
    }
    return true;
  };

  // Manual update button.
  // It saves the current values and shows a success message.
  const saveChanges = async () => {
    if (!validate()) return;
    await updateNote(route.params.id, {title, content, category});
    Alert.alert('Success', 'Note updated successfully.');
    isLeavingRef.current = true;
    navigation.goBack();
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.autoSaveText}>{autoSaveStatus}</Text>
        <InputWithLabel label="Title" value={title} onChangeText={handleTitleChange} />
        <InputWithLabel
          label="Content"
          value={content}
          onChangeText={handleContentChange}
          multiline
          numberOfLines={8}
          textAlignVertical="top"
          style={styles.contentInput}
        />
        <Text style={styles.label}>Category</Text>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={category} onValueChange={itemValue => handleCategoryChange(String(itemValue))}>
            {categories.map(item => (
              <Picker.Item key={item} label={item} value={item} />
            ))}
          </Picker>
        </View>
        <AppButton title="Update Note" theme="success" onPress={saveChanges} />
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
    padding: 16,
    borderRadius: 14,
  },
  autoSaveText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
  },
  contentInput: {
    minHeight: 160,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    marginBottom: 16,
    overflow: 'hidden',
  },
});

export default EditNoteScreen;
