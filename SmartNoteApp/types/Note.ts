// Shared TypeScript data structures for notes and categories.
// These types are used by screens, database functions, and cloud API functions.

export type Note = {
  id?: number;
  title: string;
  content: string;
  category: string;
  created_at?: string;
  updated_at?: string;
  synced?: number;

  // cloud_id is the note ID in the server database.
  cloud_id?: number | null;

  // local_id is sent to the server so the server knows which local note created the cloud note.
  local_id?: number | null;
};

export type Category = {
  id: number;
  name: string;
  count?: number;
  created_at?: string;
  updated_at?: string;
};

export const DEFAULT_CATEGORIES = [
  'Personal',
  'Study',
  'Work',
  'Ideas',
  'Reminder',
  'Uncategorized',
];
