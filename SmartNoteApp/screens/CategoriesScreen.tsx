// Screen used to manage note categories.
// User can add a category using the Add Category card.
// User can tap a category to open a popup for Update or Delete.
// Uncategorized is protected because it is the default fallback category.
// When deleting a category, user can choose to move notes to Uncategorized or delete those notes too.

import React, {useCallback, useState} from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableHighlight,
  TouchableOpacity,
  View,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {Category} from '../types/Note';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../database/db-service';

const DEFAULT_CATEGORY = 'Uncategorized';

const CategoriesScreen = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteNotesWithCategory, setDeleteNotesWithCategory] = useState(false);

  // Load all categories and their note count from local SQLite.
  const loadCategories = async () => {
    const result = await getCategories();
    setCategories(result);
  };

  useFocusEffect(
    useCallback(() => {
      loadCategories();
    }, []),
  );

  // Close all popups and clear temporary form values.
  const resetModalState = () => {
    setCategoryName('');
    setActiveCategory(null);
    setAddModalVisible(false);
    setEditModalVisible(false);
    setDeleteModalVisible(false);
    setDeleteNotesWithCategory(false);
  };

  // Make sure category name is valid.
  // The name cannot be empty and cannot duplicate another category.
  const validateCategoryName = (name: string, currentCategoryId?: number) => {
    const cleanName = name.trim();

    if (cleanName.length === 0) {
      Alert.alert('Validation Error', 'Category name cannot be empty.');
      return false;
    }

    const duplicate = categories.some(
      item =>
        item.name.trim().toLowerCase() === cleanName.toLowerCase() &&
        item.id !== currentCategoryId,
    );

    if (duplicate) {
      Alert.alert('Validation Error', 'This category already exists.');
      return false;
    }

    return true;
  };

  // Open popup for adding a new category.
  const openAddModal = () => {
    setCategoryName('');
    setActiveCategory(null);
    setAddModalVisible(true);
  };

  // Tapping a category opens a popup with Update and Delete actions.
  const openCategoryActionModal = (category: Category) => {
    setActiveCategory(category);
    setCategoryName(category.name);
    setDeleteNotesWithCategory(false);
    setEditModalVisible(true);
  };

  // Create a new category from the add popup.
  const confirmAddCategory = async () => {
    if (!validateCategoryName(categoryName)) return;

    try {
      await createCategory(categoryName);
      resetModalState();
      loadCategories();
      Alert.alert('Success', 'Category created successfully.');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Unable to create category.');
    }
  };

  // Rename the selected category.
  // Notes under that category are also updated in db-service.ts.
  const confirmUpdateCategory = async () => {
    if (!activeCategory) return;

    if (activeCategory.name === DEFAULT_CATEGORY) {
      Alert.alert('Protected Category', 'Uncategorized is protected and cannot be renamed.');
      return;
    }

    if (!validateCategoryName(categoryName, activeCategory.id)) return;

    try {
      await updateCategory(activeCategory.id, categoryName);
      resetModalState();
      loadCategories();
      Alert.alert('Success', 'Category updated successfully. Notes under this category were updated too.');
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Unable to update category.');
    }
  };

  // Open a second confirmation popup before deleting a category.
  // This prevents accidental category deletion.
  const openDeleteConfirmation = () => {
    if (!activeCategory) return;

    if (activeCategory.name === DEFAULT_CATEGORY) {
      Alert.alert('Protected Category', 'Uncategorized cannot be deleted.');
      return;
    }

    setEditModalVisible(false);
    setDeleteNotesWithCategory(false);
    setDeleteModalVisible(true);
  };

  // Delete the selected category after confirmation.
  // User can either move its notes to Uncategorized or delete those notes too.
  const confirmDeleteCategory = async () => {
    if (!activeCategory) return;

    try {
      await deleteCategory(activeCategory.id, deleteNotesWithCategory);
      resetModalState();
      loadCategories();
      Alert.alert(
        'Success',
        deleteNotesWithCategory
          ? 'Category and all notes under it were deleted.'
          : 'Category was deleted. Notes were moved to Uncategorized.',
      );
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Unable to delete category.');
    }
  };

  // Render one category card in the list.
  const renderCategory = ({item}: {item: Category}) => {
    const isProtected = item.name === DEFAULT_CATEGORY;

    return (
      <TouchableHighlight
        underlayColor="#E5E7EB"
        style={[styles.categoryCard, isProtected && styles.protectedCard]}
        onPress={() => openCategoryActionModal(item)}>
        <View style={styles.categoryContent}>
          <View style={styles.categoryInfo}>
            <Text style={[styles.category, isProtected && styles.protectedCategoryText]}>{item.name}</Text>
            <Text style={styles.count}>{item.count || 0} note(s)</Text>
          </View>
          <Text style={styles.tapHint}>{isProtected ? 'Protected' : 'Tap to manage'}</Text>
        </View>
      </TouchableHighlight>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerTextGroup}>
          <Text style={styles.pageTitle}>Categories</Text>
          <Text style={styles.pageSubtitle}>
            Tap a category to update or delete it. Uncategorized is protected.
          </Text>
        </View>
      </View>

      {/* Category list. The footer is the Add Category card. */}
      <FlatList
        data={categories}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.list}
        renderItem={renderCategory}
        ListFooterComponent={
          <TouchableHighlight
            underlayColor="#DBEAFE"
            style={[styles.categoryCard, styles.addCard]}
            onPress={openAddModal}>
            <View style={styles.addContent}>
              <View style={styles.plusCircle}>
                <Text style={styles.plusText}>+</Text>
              </View>
              <Text style={styles.addText}>Add Category</Text>
            </View>
          </TouchableHighlight>
        }
      />

      {/* Popup for creating a new category. */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={resetModalState}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Category</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={resetModalState}
                accessibilityLabel="Close add category popup">
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.modalInput}
              placeholder="Example: Exam, Project, Travel"
              placeholderTextColor="#9CA3AF"
              value={categoryName}
              onChangeText={setCategoryName}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.okButton]} onPress={confirmAddCategory}>
                <Text style={styles.okText}>OK</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Popup for updating or deleting the selected category. */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={resetModalState}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage Category</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={resetModalState}
                accessibilityLabel="Close manage category popup">
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={[styles.modalInput, activeCategory?.name === DEFAULT_CATEGORY && styles.disabledInput]}
              placeholder="Category name"
              placeholderTextColor="#9CA3AF"
              value={categoryName}
              onChangeText={setCategoryName}
              editable={activeCategory?.name !== DEFAULT_CATEGORY}
              autoFocus={activeCategory?.name !== DEFAULT_CATEGORY}
            />
            {activeCategory?.name === DEFAULT_CATEGORY && (
              <Text style={styles.protectedMessage}>
                Uncategorized is the default fallback category, so it cannot be renamed or deleted.
              </Text>
            )}
            <View style={styles.modalActionsThree}>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.deleteButton,
                  styles.threeButton,
                  activeCategory?.name === DEFAULT_CATEGORY && styles.disabledButton,
                ]}
                onPress={openDeleteConfirmation}
                disabled={activeCategory?.name === DEFAULT_CATEGORY}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  styles.okButton,
                  styles.threeButton,
                  activeCategory?.name === DEFAULT_CATEGORY && styles.disabledButton,
                ]}
                onPress={confirmUpdateCategory}
                disabled={activeCategory?.name === DEFAULT_CATEGORY}>
                <Text style={styles.okText}>Update</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Final delete confirmation popup. */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={resetModalState}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Delete Category</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={resetModalState}
                accessibilityLabel="Close delete category popup">
                <Text style={styles.closeText}>×</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.modalMessage}>Delete “{activeCategory?.name}”?</Text>
            <Text style={styles.modalSubText}>
              By default, notes under this category will be moved to Uncategorized.
            </Text>

            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.checkboxRow}
              onPress={() => setDeleteNotesWithCategory(!deleteNotesWithCategory)}>
              <View style={[styles.checkbox, deleteNotesWithCategory && styles.checkboxChecked]}>
                {deleteNotesWithCategory && <Text style={styles.checkboxTick}>✓</Text>}
              </View>
              <Text style={styles.checkboxLabel}>Delete all notes under this category</Text>
            </TouchableOpacity>

            <View style={styles.modalActions}>
              <TouchableOpacity style={[styles.modalButton, styles.confirmButton]} onPress={confirmDeleteCategory}>
                <Text style={styles.confirmText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTextGroup: {
    flex: 1,
  },
  pageTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 4,
  },
  pageSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  list: {
    paddingBottom: 30,
  },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginBottom: 12,
    overflow: 'hidden',
  },
  protectedCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryContent: {
    minHeight: 76,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryInfo: {
    flex: 1,
    paddingRight: 12,
  },
  category: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  protectedCategoryText: {
    color: '#6B7280',
  },
  count: {
    color: '#6B7280',
    marginTop: 4,
  },
  tapHint: {
    color: '#2563EB',
    fontWeight: '800',
    fontSize: 13,
  },
  addCard: {
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderStyle: 'dashed',
  },
  addContent: {
    minHeight: 76,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  plusCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  plusText: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '900',
  },
  addText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1D4ED8',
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
  disabledInput: {
    backgroundColor: '#F3F4F6',
    color: '#6B7280',
  },
  protectedMessage: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 19,
    marginTop: -8,
    marginBottom: 14,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  modalActionsThree: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginLeft: 8,
    alignItems: 'center',
  },
  threeButton: {
    flex: 1,
  },
  okButton: {
    backgroundColor: '#2563EB',
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
  },
  confirmButton: {
    backgroundColor: '#DC2626',
  },
  disabledButton: {
    backgroundColor: '#D1D5DB',
  },
  okText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  deleteText: {
    color: '#B91C1C',
    fontWeight: '800',
  },
  confirmText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  modalMessage: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 6,
  },
  modalSubText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 14,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    marginBottom: 16,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    backgroundColor: '#FFFFFF',
  },
  checkboxChecked: {
    backgroundColor: '#DC2626',
    borderColor: '#DC2626',
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
});

export default CategoriesScreen;
