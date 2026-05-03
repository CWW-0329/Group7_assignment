// Local SQLite database service for the mobile app.
// This file is responsible for saving data inside the Android phone or emulator.

import {Category, DEFAULT_CATEGORIES, Note} from '../types/Note';

const SQLite = require('react-native-sqlite-storage');
SQLite.DEBUG(false);
SQLite.enablePromise(false);

// Name of the SQLite file created on the Android phone/emulator.
const DB_NAME = 'smartNotes.sqlite';

// This category cannot be deleted because notes need a safe default category.
const DEFAULT_CATEGORY = 'Uncategorized';

// Open the SQLite database inside the Android phone or emulator.
const openDatabase = (): Promise<any> => {
  return new Promise((resolve, reject) => {
    SQLite.openDatabase(
      {name: DB_NAME, createFromLocation: '~smartNotes.sqlite'},
      (db: any) => resolve(db),
      (error: any) => reject(error),
    );
  });
};

// Run one SQL command with optional values.
// This keeps repeated SQLite transaction code in one helper.
const runQuery = async (sql: string, params: any[] = []): Promise<any> => {
  const db = await openDatabase();

  return new Promise((resolve, reject) => {
    db.transaction((tx: any) => {
      tx.executeSql(
        sql,
        params,
        (_tx: any, result: any) => resolve(result),
        (_tx: any, error: any) => {
          reject(error);
          return false;
        },
      );
    });
  });
};

// Insert default categories only when the category table is empty.
// This gives the user ready-made categories in a fresh app install.
const seedCategories = async () => {
  const now = new Date().toISOString();
  const result = await runQuery('SELECT COUNT(*) AS total FROM categories');
  const total = result.rows.raw()[0]?.total ?? 0;

  if (total === 0) {
    for (const name of DEFAULT_CATEGORIES) {
      await runQuery(
        `INSERT OR IGNORE INTO categories (name, created_at, updated_at)
         VALUES (?, ?, ?)`,
        [name, now, now],
      );
    }
  }
};

// Create local database tables for a fresh app installation.
// This function is called before database operations to make sure tables exist.
// notes table:
//   stores note records with their title, content, category, timestamps, sync status, and cloud ID.
// categories table:
//   stores both default categories and categories created by user.
// deleted_cloud_notes table:
//   remembers cloud note IDs when a synced note is deleted locally.
export const initDatabase = async () => {
  await runQuery(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      cloud_id INTEGER
    )
  `);

  await runQuery(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // This table stores cloud IDs of notes deleted locally.
  // During sync, the app sends DELETE /notes/:id for each cloud ID.
  await runQuery(`
    CREATE TABLE IF NOT EXISTS deleted_cloud_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      cloud_id INTEGER NOT NULL UNIQUE,
      deleted_at TEXT NOT NULL
    )
  `);

  await seedCategories();
};

// Prepare note values before saving.
// Empty title becomes 'Untitled Note'.
// Empty category becomes 'Uncategorized'.
const cleanNote = (note: Partial<Note>) => ({
  title: note.title && note.title.trim() ? note.title.trim() : 'Untitled Note',
  content: note.content ?? '',
  category: note.category && note.category.trim() ? note.category.trim() : DEFAULT_CATEGORY,
});

// Read notes from the local SQLite database.
// searchText filters title and content.
// categoryFilter filters one selected category.
export const getAllNotes = async (
  searchText: string = '',
  categoryFilter: string = 'ALL',
): Promise<Note[]> => {
  await initDatabase();
  const keyword = `%${searchText}%`;

  if (categoryFilter !== 'ALL') {
    const result = await runQuery(
      `SELECT * FROM notes
       WHERE (title LIKE ? OR content LIKE ?) AND category = ?
       ORDER BY updated_at DESC`,
      [keyword, keyword, categoryFilter],
    );
    return result.rows.raw();
  }

  const result = await runQuery(
    `SELECT * FROM notes
     WHERE title LIKE ? OR content LIKE ?
     ORDER BY updated_at DESC`,
    [keyword, keyword],
  );
  return result.rows.raw();
};

// Read one local note by ID.
export const getNoteById = async (id: number): Promise<Note | null> => {
  await initDatabase();
  const result = await runQuery('SELECT * FROM notes WHERE id = ?', [id]);
  const rows = result.rows.raw();
  return rows.length > 0 ? rows[0] : null;
};

// Create the first auto-saved draft note.
// This runs only once when the user starts typing a new note.
// It returns the new local note ID.
// AddNoteScreen stores this ID so later auto-saves update the same note instead of creating duplicates.
export const createAutoSavedNote = async (note: Partial<Note>): Promise<number> => {
  await initDatabase();
  const now = new Date().toISOString();
  const data = cleanNote(note);

  await runQuery(
    `INSERT OR IGNORE INTO categories (name, created_at, updated_at)
     VALUES (?, ?, ?)`,
    [data.category, now, now],
  );

  const result = await runQuery(
    `INSERT INTO notes (title, content, category, created_at, updated_at, synced, cloud_id)
     VALUES (?, ?, ?, ?, ?, 0, NULL)`,
    [data.title, data.content, data.category, now, now],
  );

  return result.insertId;
};

// Update an existing auto-saved draft.
// This prevents duplicate notes while the user keeps typing.
// synced = 0 means this local note still needs to be uploaded to cloud.
export const updateAutoSavedNote = async (id: number, note: Partial<Note>) => {
  await initDatabase();
  const now = new Date().toISOString();
  const data = cleanNote(note);

  await runQuery(
    `INSERT OR IGNORE INTO categories (name, created_at, updated_at)
     VALUES (?, ?, ?)`,
    [data.category, now, now],
  );

  return runQuery(
    `UPDATE notes
     SET title = ?, content = ?, category = ?, updated_at = ?, synced = 0
     WHERE id = ?`,
    [data.title, data.content, data.category, now, id],
  );
};

// Manual Save and Update button reuse the same update logic as auto-save.
export const updateNote = async (id: number, note: Partial<Note>) => {
  return updateAutoSavedNote(id, note);
};

// Save a cloud note ID into the delete queue.
// This is needed because the local note row will be deleted, but the cloud copy must be deleted during sync.
const queueCloudDelete = async (cloudId?: number | null) => {
  if (!cloudId) return;

  await runQuery(
    `INSERT OR IGNORE INTO deleted_cloud_notes (cloud_id, deleted_at)
     VALUES (?, ?)`,
    [cloudId, new Date().toISOString()],
  );
};

// Delete one local note from SQLite.
// If the note was already uploaded before, its cloud_id is stored first.
// During cloud sync, DELETE /notes/:id will remove that cloud copy.
export const deleteNote = async (id: number) => {
  await initDatabase();
  const result = await runQuery('SELECT cloud_id FROM notes WHERE id = ?', [id]);
  const note = result.rows.raw()[0];

  if (note?.cloud_id) {
    await queueCloudDelete(note.cloud_id);
  }

  return runQuery('DELETE FROM notes WHERE id = ?', [id]);
};

// Read all categories and count how many local notes are inside each category.
export const getCategories = async (): Promise<Category[]> => {
  await initDatabase();
  const result = await runQuery(
    `SELECT c.id, c.name, c.created_at, c.updated_at, COUNT(n.id) AS count
     FROM categories c
     LEFT JOIN notes n ON n.category = c.name
     GROUP BY c.id, c.name, c.created_at, c.updated_at
     ORDER BY c.name`,
  );
  return result.rows.raw();
};

// Read category names for picker and filter buttons.
export const getCategoryNames = async (): Promise<string[]> => {
  await initDatabase();
  const result = await runQuery('SELECT name FROM categories ORDER BY name');
  return result.rows.raw().map((row: any) => row.name);
};

// Create a new user category after validation in the screen.
export const createCategory = async (name: string) => {
  await initDatabase();
  const cleanName = name.trim();
  const now = new Date().toISOString();

  if (!cleanName) throw new Error('Category name cannot be empty.');

  return runQuery(
    `INSERT INTO categories (name, created_at, updated_at)
     VALUES (?, ?, ?)`,
    [cleanName, now, now],
  );
};

// Rename a category.
// Notes using the old category name are also updated to the new name.
// Those notes become unsynced because the cloud copy is now outdated.
export const updateCategory = async (id: number, newName: string) => {
  await initDatabase();
  const cleanName = newName.trim();
  const now = new Date().toISOString();

  if (!cleanName) throw new Error('Category name cannot be empty.');

  const result = await runQuery('SELECT name FROM categories WHERE id = ?', [id]);
  const rows = result.rows.raw();
  if (rows.length === 0) throw new Error('Category not found.');

  const oldName = rows[0].name;
  if (oldName === DEFAULT_CATEGORY) {
    throw new Error('Uncategorized cannot be renamed.');
  }

  await runQuery('UPDATE categories SET name = ?, updated_at = ? WHERE id = ?', [cleanName, now, id]);

  await runQuery(
    `UPDATE notes
     SET category = ?, updated_at = ?, synced = 0
     WHERE category = ?`,
    [cleanName, now, oldName],
  );
};

// Delete a category.
// User can move notes to Uncategorized or delete notes under the category.
export const deleteCategory = async (
  id: number,
  deleteNotesUnderCategory: boolean = false,
) => {
  await initDatabase();
  const result = await runQuery('SELECT name FROM categories WHERE id = ?', [id]);
  const rows = result.rows.raw();
  if (rows.length === 0) throw new Error('Category not found.');

  const categoryName = rows[0].name;
  if (categoryName === DEFAULT_CATEGORY) {
    throw new Error('Uncategorized cannot be deleted.');
  }

  if (deleteNotesUnderCategory) {
    const notes = await runQuery(
      'SELECT cloud_id FROM notes WHERE category = ? AND cloud_id IS NOT NULL',
      [categoryName],
    );

    for (const note of notes.rows.raw()) {
      await queueCloudDelete(note.cloud_id);
    }

    await runQuery('DELETE FROM notes WHERE category = ?', [categoryName]);
  } else {
    const now = new Date().toISOString();
    await runQuery(
      `UPDATE notes
       SET category = ?, updated_at = ?, synced = 0
       WHERE category = ?`,
      [DEFAULT_CATEGORY, now, categoryName],
    );
  }

  return runQuery('DELETE FROM categories WHERE id = ?', [id]);
};

// Read local notes that need cloud upload/update.
// synced = 0 means the note is new or edited locally.
export const getUnsyncedNotes = async (): Promise<Note[]> => {
  await initDatabase();
  const result = await runQuery('SELECT * FROM notes WHERE synced = 0 ORDER BY updated_at DESC');
  return result.rows.raw();
};

// Read cloud note IDs that must be deleted from the server.
export const getDeletedCloudNoteIds = async (): Promise<number[]> => {
  await initDatabase();
  const result = await runQuery('SELECT cloud_id FROM deleted_cloud_notes ORDER BY deleted_at ASC');
  return result.rows.raw().map((row: any) => row.cloud_id);
};

// Remove one delete queue record after the server delete succeeds.
export const removeDeletedCloudNoteId = async (cloudId: number) => {
  await initDatabase();
  return runQuery('DELETE FROM deleted_cloud_notes WHERE cloud_id = ?', [cloudId]);
};

// After upload succeeds, update local notes with their server cloud ID.
// This makes future sync use PUT instead of POST for the same note.
export const markUploadedNotesAsSynced = async (cloudNotes: Note[]) => {
  await initDatabase();

  for (const cloudNote of cloudNotes) {
    const localId = cloudNote.local_id;
    const cloudId = cloudNote.id;

    if (localId && cloudId) {
      await runQuery(
        `UPDATE notes
         SET synced = 1, cloud_id = ?
         WHERE id = ?`,
        [cloudId, localId],
      );
    }
  }
};

// Insert or update notes downloaded from the server.
// This is used by the Download Notes from Cloud button.
// The function checks cloud_id first so the same cloud note is not inserted twice.
export const insertDownloadedNote = async (cloudNote: Note) => {
  await initDatabase();
  const now = new Date().toISOString();
  const cloudId = cloudNote.id;
  const localId = cloudNote.local_id || null;

  if (!cloudId) {
    throw new Error('Cloud note ID is missing.');
  }

  const data = cleanNote(cloudNote);
  const createdAt = cloudNote.created_at || now;
  const updatedAt = cloudNote.updated_at || now;

  await runQuery(
    `INSERT OR IGNORE INTO categories (name, created_at, updated_at)
     VALUES (?, ?, ?)`,
    [data.category, now, now],
  );

  // If this cloud note already exists locally, update it.
  const existingCloudNote = await runQuery('SELECT id FROM notes WHERE cloud_id = ?', [cloudId]);
  const existingRows = existingCloudNote.rows.raw();

  if (existingRows.length > 0) {
    return runQuery(
      `UPDATE notes
       SET title = ?, content = ?, category = ?, created_at = ?, updated_at = ?, synced = 1, cloud_id = ?
       WHERE id = ?`,
      [data.title, data.content, data.category, createdAt, updatedAt, cloudId, existingRows[0].id],
    );
  }

  // Otherwise insert it as a new local note.
  return runQuery(
    `INSERT INTO notes (title, content, category, created_at, updated_at, synced, cloud_id)
     VALUES (?, ?, ?, ?, ?, 1, ?)`,
    [data.title, data.content, data.category, createdAt, updatedAt, cloudId],
  );
};
