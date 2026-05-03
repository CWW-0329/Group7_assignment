// Cloud API service for the React Native app.
// This file talks to the Node.js Express server using Web-based REST API.


import {Note} from '../types/Note';

const API_BASE_URL = 'http://10.0.2.2:5000';

// Common API request helper.
// The path parameter is the API endpoint, such as /notes or /testing.
// The options parameter contains method, body, and other fetch settings.
// This function returns JSON data if the request succeeds.
// It throws an error if the request fails.
const apiRequest = async (path: string, options: RequestInit = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {'Content-Type': 'application/json'},
    ...options,
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.message || 'Cloud API request failed.');
  }

  return data;
};

// GET /testing
// Check whether the server is running.
export const checkCloudConnection = async () => {
  return apiRequest('/testing', {method: 'GET'});
};

// GET /notes
// Download all notes from the server database.
export const getNotes = async (): Promise<Note[]> => {
  const data = await apiRequest('/notes', {method: 'GET'});
  return data.notes || [];
};

// POST /notes
// Create a new note in the server database.
export const createCloudNote = async (note: Note): Promise<Note> => {
  const data = await apiRequest('/notes', {
    method: 'POST',
    body: JSON.stringify({
      local_id: note.id,
      title: note.title,
      content: note.content,
      category: note.category,
      created_at: note.created_at,
      updated_at: note.updated_at,
    }),
  });

  return data.note;
};

// PUT /notes/:id
// Update an existing note in the server database.
export const updateCloudNote = async (cloudId: number, note: Note): Promise<Note> => {
  const data = await apiRequest(`/notes/${cloudId}`, {
    method: 'PUT',
    body: JSON.stringify({
      local_id: note.id,
      title: note.title,
      content: note.content,
      category: note.category,
      created_at: note.created_at,
      updated_at: note.updated_at,
    }),
  });

  return data.note;
};

// DELETE /notes/:id
// Delete one note from the server database.
export const deleteCloudNote = async (cloudId: number) => {
  return apiRequest(`/notes/${cloudId}`, {method: 'DELETE'});
};

// Upload local notes that are not synced.
// For each local note:
//   no cloud_id  -> create a new cloud note using POST /notes
//   has cloud_id -> update existing cloud note using PUT /notes/:id
// The returned cloud notes include server IDs, which will be saved locally later.
export const uploadNotesToCloud = async (notes: Note[]) => {
  const savedNotes: Note[] = [];

  for (const note of notes) {
    const savedNote = note.cloud_id
      ? await updateCloudNote(note.cloud_id, note)
      : await createCloudNote(note);

    savedNotes.push(savedNote);
  }

  return {success: true, count: savedNotes.length, notes: savedNotes};
};

// Download all notes from the server database using GET /notes.
// This only reads cloud data. It does not change anything on the server.
export const downloadNotesFromCloud = async (): Promise<Note[]> => {
  return getNotes();
};
