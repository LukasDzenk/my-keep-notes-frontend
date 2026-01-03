import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Note, Label, NoteChange } from '@/types';

interface KeepNotesDB extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      'by-updated': string;
      'by-archived': number;
      'by-trashed': number;
      'by-pinned': number;
    };
  };
  labels: {
    key: string;
    value: Label;
  };
  pendingChanges: {
    key: string;
    value: NoteChange;
    indexes: {
      'by-updated': string;
    };
  };
  syncMeta: {
    key: string;
    value: {
      key: string;
      value: string;
    };
  };
}

const DB_NAME = 'keep-notes-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<KeepNotesDB>> | null = null;

async function getDB(): Promise<IDBPDatabase<KeepNotesDB>> {
  if (!dbPromise) {
    dbPromise = openDB<KeepNotesDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Notes store
        const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
        notesStore.createIndex('by-updated', 'updated_at');
        notesStore.createIndex('by-archived', 'is_archived');
        notesStore.createIndex('by-trashed', 'is_trashed');
        notesStore.createIndex('by-pinned', 'is_pinned');

        // Labels store
        db.createObjectStore('labels', { keyPath: 'id' });

        // Pending changes for offline sync
        const changesStore = db.createObjectStore('pendingChanges', { keyPath: 'id' });
        changesStore.createIndex('by-updated', 'updated_at');

        // Sync metadata
        db.createObjectStore('syncMeta', { keyPath: 'key' });
      },
    });
  }
  return dbPromise;
}

// Notes operations
export const notesDB = {
  async getAll(): Promise<Note[]> {
    const db = await getDB();
    return db.getAll('notes');
  },

  async get(id: string): Promise<Note | undefined> {
    const db = await getDB();
    return db.get('notes', id);
  },

  async put(note: Note): Promise<void> {
    const db = await getDB();
    await db.put('notes', note);
  },

  async putMany(notes: Note[]): Promise<void> {
    const db = await getDB();
    const tx = db.transaction('notes', 'readwrite');
    await Promise.all([
      ...notes.map(note => tx.store.put(note)),
      tx.done,
    ]);
  },

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('notes', id);
  },

  async clear(): Promise<void> {
    const db = await getDB();
    await db.clear('notes');
  },

  async getFiltered(params: {
    archived?: boolean;
    trashed?: boolean;
    labelId?: string;
  }): Promise<Note[]> {
    const allNotes = await this.getAll();
    return allNotes.filter(note => {
      if (params.archived !== undefined && note.is_archived !== params.archived) return false;
      if (params.trashed !== undefined && note.is_trashed !== params.trashed) return false;
      if (params.labelId && !note.labels?.some(l => l.id === params.labelId)) return false;
      return true;
    });
  },

  async search(query: string): Promise<Note[]> {
    const allNotes = await this.getAll();
    const lowerQuery = query.toLowerCase();
    return allNotes.filter(note =>
      !note.is_trashed &&
      (note.title.toLowerCase().includes(lowerQuery) ||
        note.content.toLowerCase().includes(lowerQuery))
    );
  },
};

// Labels operations
export const labelsDB = {
  async getAll(): Promise<Label[]> {
    const db = await getDB();
    return db.getAll('labels');
  },

  async get(id: string): Promise<Label | undefined> {
    const db = await getDB();
    return db.get('labels', id);
  },

  async put(label: Label): Promise<void> {
    const db = await getDB();
    await db.put('labels', label);
  },

  async putMany(labels: Label[]): Promise<void> {
    const db = await getDB();
    const tx = db.transaction('labels', 'readwrite');
    await Promise.all([
      ...labels.map(label => tx.store.put(label)),
      tx.done,
    ]);
  },

  async delete(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('labels', id);
  },

  async clear(): Promise<void> {
    const db = await getDB();
    await db.clear('labels');
  },
};

// Pending changes for offline sync
export const pendingChangesDB = {
  async getAll(): Promise<NoteChange[]> {
    const db = await getDB();
    return db.getAll('pendingChanges');
  },

  async add(change: NoteChange): Promise<void> {
    const db = await getDB();
    await db.put('pendingChanges', change);
  },

  async remove(id: string): Promise<void> {
    const db = await getDB();
    await db.delete('pendingChanges', id);
  },

  async clear(): Promise<void> {
    const db = await getDB();
    await db.clear('pendingChanges');
  },
};

// Sync metadata
export const syncMetaDB = {
  async get(key: string): Promise<string | undefined> {
    const db = await getDB();
    const result = await db.get('syncMeta', key);
    return result?.value;
  },

  async set(key: string, value: string): Promise<void> {
    const db = await getDB();
    await db.put('syncMeta', { key, value });
  },
};

