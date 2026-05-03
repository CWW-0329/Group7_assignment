// Node.js Express API server for the Smart Note App.
// This file represents the cloud/server side of the assignment.
// The React Native app sends HTTP requests to this server using fetch().
// The server then performs SQL operations on cloud_notes.sqlite.
//
// Run this file from inside the SmartNoteApp folder:
//   node server.js

const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

// Create the Express app and choose port 5000 for the local API server.
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Open the server-side SQLite database file.
// If the file does not exist, SQLite creates it automatically.
const db = new sqlite3.Database('cloud_notes.sqlite');

// Create the cloud note table for a new project.
db.run(`
  CREATE TABLE IF NOT EXISTS cloud_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    local_id INTEGER,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`);

// Clean note data before saving to the cloud database.
// The server also protects the database from empty title/category values.
function prepareNote(note) {
  const now = new Date().toISOString();

  return {
    local_id: note.local_id || null,
    title: note.title && note.title.trim() ? note.title.trim() : 'Untitled Note',
    content: note.content || '',
    category: note.category && note.category.trim() ? note.category.trim() : 'Uncategorized',
    created_at: note.created_at || now,
    updated_at: note.updated_at || now,
  };
}

// Send the same JSON error response format for all API errors.
function sendServerError(res, error) {
  res.status(500).json({
    success: false,
    message: error.message || 'Server error',
  });
}

// GET /testing
// Check whether the server is running.
app.get('/testing', (req, res) => {
  res.json({
    success: true,
    message: 'REST API server is running',
    database: 'cloud_notes.sqlite',
  });
});

// GET /notes
// The app calls this when user presses Download Notes from Cloud.
// SQL used here: SELECT all cloud notes from cloud_notes.sqlite.
app.get('/notes', (req, res) => {
  db.all('SELECT * FROM cloud_notes ORDER BY updated_at DESC', [], (error, notes) => {
    if (error) {
      sendServerError(res, error);
      return;
    }

    res.json({success: true, notes});
  });
});

// POST /notes
// The app calls this when a local note has no cloud_id yet.
// SQL used here: INSERT a new note into the server database.
// The server returns the newly created cloud note with its id.
app.post('/notes', (req, res) => {
  const note = prepareNote(req.body || {});

  db.run(
    `INSERT INTO cloud_notes (local_id, title, content, category, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [note.local_id, note.title, note.content, note.category, note.created_at, note.updated_at],
    function(error) {
      if (error) {
        sendServerError(res, error);
        return;
      }

      db.get('SELECT * FROM cloud_notes WHERE id = ?', [this.lastID], (readError, newNote) => {
        if (readError) {
          sendServerError(res, readError);
          return;
        }

        res.status(201).json({success: true, note: newNote});
      });
    },
  );
});

// PUT /notes/:id
// The app calls this when a local note already has a cloud_id.
// SQL used here: UPDATE the matching server note by id.
app.put('/notes/:id', (req, res) => {
  const note = prepareNote(req.body || {});

  db.run(
    `UPDATE cloud_notes
     SET local_id = ?, title = ?, content = ?, category = ?, created_at = ?, updated_at = ?
     WHERE id = ?`,
    [note.local_id, note.title, note.content, note.category, note.created_at, note.updated_at, req.params.id],
    function(error) {
      if (error) {
        sendServerError(res, error);
        return;
      }

      if (this.changes === 0) {
        res.status(404).json({success: false, message: 'Note not found'});
        return;
      }

      db.get('SELECT * FROM cloud_notes WHERE id = ?', [req.params.id], (readError, updatedNote) => {
        if (readError) {
          sendServerError(res, readError);
          return;
        }

        res.json({success: true, note: updatedNote});
      });
    },
  );
});

// DELETE /notes/:id
// The app calls this during sync for notes deleted locally.
// SQL used here: DELETE the matching server note by id.
// This prevents deleted notes from coming back after download.
app.delete('/notes/:id', (req, res) => {
  db.run('DELETE FROM cloud_notes WHERE id = ?', [req.params.id], function(error) {
    if (error) {
      sendServerError(res, error);
      return;
    }

    res.json({success: true, deleted: this.changes});
  });
});

// Start the API server.
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Smart Note REST API server: http://localhost:${PORT}`);
  console.log('Android Emulator API URL: http://10.0.2.2:5000');
});

// Close database when server stops.
process.on('SIGINT', () => {
  db.close(() => {
    console.log('Server database closed.');
    process.exit(0);
  });
});
