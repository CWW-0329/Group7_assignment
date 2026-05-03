// Screen used to create a new note.
// It has two saving methods:
//   1. Auto-save while the user is typing.
//   2. Manual Save Note button.

import React, {useEffect, useRef, useState} from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type {StackScreenProps} from '@react-navigation/stack';
import {Picker} from '@react-native-picker/picker';
import {NoteStackParamList} from '../types/NavigationTypes';
import {
  createAutoSavedNote,
  createCategory,
  getCategoryNames,
  initDatabase,
  updateAutoSavedNote,
  updateNote,
} from '../database/db-service';
import InputWithLabel from '../components/InputWithLabel';
import AppButton from '../components/AppButton';

type Props = StackScreenProps<NoteStackParamList, 'AddNote'>;

// Wait briefly before auto-saving while the user is typing.
const AUTO_SAVE_DELAY_MS = 700;
const DEFAULT_NOTE_CATEGORY = 'Uncategorized';
const ADD_CATEGORY_VALUE = '__ADD_NEW_CATEGORY__';

const AddNoteScreen = ({navigation}: Props) => {
  // Form values entered by the user.
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState(DEFAULT_NOTE_CATEGORY);
  const [categories, setCategories] = useState<string[]>([DEFAULT_NOTE_CATEGORY]);
  const [autoSaveStatus, setAutoSaveStatus] = useState('Start typing and your note will be saved automatically.');
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Refs keep the latest typed values for auto-save.
  // State values may be outdated inside delayed functions, but refs always hold the latest value.
  const draftIdRef = useRef<number | null>(null);
  const titleRef = useRef('');
  const contentRef = useRef('');
  const categoryRef = useRef(DEFAULT_NOTE_CATEGORY);
  const isLeavingRef = useRef(false);
  const isManualSavingRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSavePromiseRef = useRef<Promise<number | null> | null>(null);

  useEffect(() => {
    titleRef.current = title;
  }, [title]);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    categoryRef.current = category;
  }, [category]);

  // Make sure Uncategorized is always available in the picker.
  // This prevents notes from having no category.
  const normaliseCategoryList = (result: string[]) => {
    const unique = Array.from(new Set(result));
    return unique.includes(DEFAULT_NOTE_CATEGORY)
      ? unique
      : [DEFAULT_NOTE_CATEGORY, ...unique];
  };

  // Load category list for the picker.
  const loadCategories = async () => {
    await initDatabase();
    const result = await getCategoryNames();
    const categoryList = normaliseCategoryList(result);
    setCategories(categoryList);

    if (!categoryList.includes(categoryRef.current)) {
      setCategory(DEFAULT_NOTE_CATEGORY);
      categoryRef.current = DEFAULT_NOTE_CATEGORY;
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  // Auto-save should only run after the user types a title or content.
  // If both are empty, no note should be created.
  const hasTypedSomething = () => {
    return titleRef.current.trim().length > 0 || contentRef.current.trim().length > 0;
  };

  // Build the note object used by both auto-save and manual save.
  // Keeping this in one function prevents different save formats.
  const getDraftPayload = () => {
    return {
      title: titleRef.current,
      content: contentRef.current,
      category: categoryRef.current || DEFAULT_NOTE_CATEGORY,
    };
  };

  // Save the draft automatically without creating duplicates.
  // First save: create new note and store its ID in draftIdRef.
  // Next saves: update the same note by using draftIdRef.
  const autoSaveDraft = async () => {
    if (!hasTypedSomething()) {
      return draftIdRef.current;
    }

    if (isManualSavingRef.current) {
      return draftIdRef.current;
    }

    if (autoSavePromiseRef.current) {
      await autoSavePromiseRef.current;
    }

    const savePromise = (async () => {
      const payload = getDraftPayload();
      setAutoSaveStatus('Auto saving...');

      if (draftIdRef.current === null) {
        const newId = await createAutoSavedNote(payload);
        draftIdRef.current = newId;
      } else {
        await updateAutoSavedNote(draftIdRef.current, payload);
      }

      setAutoSaveStatus(`Auto saved at ${new Date().toLocaleTimeString()}.`);
      return draftIdRef.current;
    })();

    autoSavePromiseRef.current = savePromise;

    try {
      return await savePromise;
    } finally {
      if (autoSavePromiseRef.current === savePromise) {
        autoSavePromiseRef.current = null;
      }
    }
  };

  // Auto-save only runs when the user has typed something.
  // It will not run during manual saving to prevent duplicate notes. 
  useEffect(() => {
    if (!hasTypedSomething() || isManualSavingRef.current) {
      return;
    }

    // Clear the previous timer when the user continues typing.
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Start a new timer. The note will be saved after the user stops typing for a short time.
    debounceTimerRef.current = setTimeout(() => {
      autoSaveDraft().catch(error => {
        console.log('Auto save error:', error);
        setAutoSaveStatus('Auto save failed. Please try again.');
      });
    }, AUTO_SAVE_DELAY_MS);

    // Clear the timer when the screen updates or closes.
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [title, content, category]);

  // If user presses Back without manual save, save the draft before leaving.
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', e => {
      if (!hasTypedSomething() || isLeavingRef.current) {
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
  }, [navigation, categories]);

  // Manual Save follows the same rule as auto-save.
  // Valid examples:
  //   title empty + content exists  -> saved as Untitled Note
  //   title exists + content empty  -> saved normally
  // Invalid example:
  //   title empty + content empty   -> cannot save
  const validate = () => {
    const hasTitle = title.trim().length > 0;
    const hasContent = content.trim().length > 0;

    if (!hasTitle && !hasContent) {
      Alert.alert(
        'Validation Error',
        'Please enter a title or content before saving.',
      );
      return false;
    }

    if (category.trim().length === 0) {
      Alert.alert('Validation Error', 'Please select a category.');
      return false;
    }

    return true;
  };

  // Manual save uses the existing draft if auto-save already created one.
  const saveNote = async () => {
    if (!validate()) return;

    isManualSavingRef.current = true;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    try {
      if (autoSavePromiseRef.current) {
        await autoSavePromiseRef.current;
      }

      if (draftIdRef.current === null) {
        const newId = await createAutoSavedNote({title, content, category});
        draftIdRef.current = newId;
      } else {
        await updateNote(draftIdRef.current, {title, content, category});
      }

      Alert.alert('Success', 'Note saved successfully.');
      isLeavingRef.current = true;
      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Save Failed', error?.message || 'Unable to save note.');
    } finally {
      isManualSavingRef.current = false;
    }
  };

  // If user selects "+ Add new category", open the popup instead of changing category directly.
  const handleCategoryChange = (value: string) => {
    if (value === ADD_CATEGORY_VALUE) {
      setNewCategoryName('');
      setCategoryModalVisible(true);
      return;
    }
    setCategory(value);
  };

  const closeCategoryModal = () => {
    setNewCategoryName('');
    setCategoryModalVisible(false);
  };

  // Add a new category from the popup.
  // After creating it, select the new category for the current note.
  const addCategoryFromModal = async () => {
    const cleanName = newCategoryName.trim();

    if (cleanName.length === 0) {
      Alert.alert('Validation Error', 'Category name cannot be empty.');
      return;
    }

    const duplicate = categories.some(
      item => item.trim().toLowerCase() === cleanName.toLowerCase(),
    );

    if (duplicate) {
      Alert.alert('Validation Error', 'This category already exists.');
      return;
    }

    try {
      await createCategory(cleanName);
      const result = await getCategoryNames();
      setCategories(normaliseCategoryList(result));
      setCategory(cleanName);
      categoryRef.current = cleanName;
      closeCategoryModal();
      Alert.alert('Success', 'Category added successfully.');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Unable to create category.');
    }
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        {/* Shows whether auto-save is waiting, saving, or completed. */}
        <Text style={styles.autoSaveText}>{autoSaveStatus}</Text>
        <InputWithLabel
          label="Title"
          placeholder="Enter note title"
          value={title}
          onChangeText={setTitle}
        />
        <InputWithLabel
          label="Content"
          placeholder="Write your note here"
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={8}
          textAlignVertical="top"
          style={styles.contentInput}
        />
        {/* Category picker. User can choose existing category or add a new one. */}
        <Text style={styles.label}>Category</Text>
        <View style={styles.pickerWrapper}>
          <Picker selectedValue={category} onValueChange={itemValue => handleCategoryChange(String(itemValue))}>
            {categories.map(item => (
              <Picker.Item key={item} label={item} value={item} />
            ))}
            <Picker.Item label="+ Add new category" value={ADD_CATEGORY_VALUE} />
          </Picker>
        </View>
        <Text style={styles.helperText}>
          New notes are saved under Uncategorized by default. Choose + Add new category to create one immediately.
        </Text>
        <AppButton title="Save Note" theme="success" onPress={saveNote} />
      </View>

      {/* Popup for adding a new category while creating a note. */}
      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeCategoryModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Category</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={closeCategoryModal}
                accessibilityLabel="Close add category popup">
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.modalInput}
              placeholder="Example: Exam, Project, Travel"
              placeholderTextColor="#9CA3AF"
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.okButton]} onPress={addCategoryFromModal}>
                <Text style={styles.okText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
    marginBottom: 8,
    overflow: 'hidden',
  },
  helperText: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    marginLeft: 10,
  },
  closeText: {
    fontSize: 24,
    lineHeight: 26,
    color: '#111827',
    fontWeight: '900',
  },
  modalInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#111827',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    marginLeft: 8,
  },
  okButton: {
    backgroundColor: '#2563EB',
  },
  okText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

export default AddNoteScreen;
