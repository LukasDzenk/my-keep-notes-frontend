import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { Note, Label, NoteColor, ChecklistItem, ViewMode, NavSection, Conflict } from '@/types';
import { notesApi, labelsApi } from '@/lib/api';
import { notesDB, labelsDB } from '@/lib/db';
import { syncService } from '@/lib/sync';

interface NotesState {
  notes: Note[];
  labels: Label[];
  selectedNote: Note | null;
  viewMode: ViewMode;
  navSection: NavSection;
  searchQuery: string;
  isLoading: boolean;
  isOnline: boolean;
  conflicts: Conflict[];
  pendingCount: number;
  
  // Data operations
  fetchNotes: () => Promise<void>;
  fetchLabels: () => Promise<void>;
  createNote: (note: Partial<Note>) => Promise<Note>;
  updateNote: (id: string, updates: Partial<Note>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  
  // Label operations
  createLabel: (name: string) => Promise<Label>;
  updateLabel: (id: string, name: string) => Promise<void>;
  deleteLabel: (id: string) => Promise<void>;
  
  // UI operations
  setSelectedNote: (note: Note | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setNavSection: (section: NavSection) => void;
  setSearchQuery: (query: string) => void;
  
  // Sync operations
  sync: () => Promise<void>;
  resolveConflict: (noteId: string, keepLocal: boolean) => Promise<void>;
  setOnline: (online: boolean) => void;
  
  // Trash operations
  emptyTrash: () => Promise<void>;
}

export const useNotesStore = create<NotesState>((set, get) => ({
  notes: [],
  labels: [],
  selectedNote: null,
  viewMode: 'grid',
  navSection: 'notes',
  searchQuery: '',
  isLoading: false,
  isOnline: navigator.onLine,
  conflicts: [],
  pendingCount: 0,

  fetchNotes: async () => {
    set({ isLoading: true });
    try {
      const { navSection, searchQuery, isOnline } = get();
      
      if (isOnline) {
        // Fetch from API
        let params: { archived?: boolean; trashed?: boolean; label_id?: string } = {};
        
        if (navSection === 'archive') {
          params.archived = true;
        } else if (navSection === 'trash') {
          params.trashed = true;
        } else if (navSection !== 'notes' && navSection !== 'reminders') {
          // It's a label ID
          params.label_id = navSection;
        }

        let notes: Note[];
        if (searchQuery) {
          notes = await notesApi.search(searchQuery);
        } else {
          notes = await notesApi.list(params);
        }
        
        // Update local DB
        await notesDB.putMany(notes);
        set({ notes, isLoading: false });
      } else {
        // Fetch from local DB
        let params: { archived?: boolean; trashed?: boolean; labelId?: string } = {};
        
        if (navSection === 'archive') {
          params.archived = true;
          params.trashed = false;
        } else if (navSection === 'trash') {
          params.trashed = true;
        } else if (navSection !== 'notes' && navSection !== 'reminders') {
          params.labelId = navSection;
          params.archived = false;
          params.trashed = false;
        } else {
          params.archived = false;
          params.trashed = false;
        }

        let notes: Note[];
        if (searchQuery) {
          notes = await notesDB.search(searchQuery);
        } else {
          notes = await notesDB.getFiltered(params);
        }
        
        set({ notes, isLoading: false });
      }
    } catch (error) {
      console.error('Failed to fetch notes:', error);
      // Fallback to local DB
      const notes = await notesDB.getAll();
      set({ notes, isLoading: false });
    }
  },

  fetchLabels: async () => {
    try {
      if (get().isOnline) {
        const labels = await labelsApi.list();
        await labelsDB.putMany(labels);
        set({ labels });
      } else {
        const labels = await labelsDB.getAll();
        set({ labels });
      }
    } catch (error) {
      console.error('Failed to fetch labels:', error);
      const labels = await labelsDB.getAll();
      set({ labels });
    }
  },

  createNote: async (noteData: Partial<Note>) => {
    const id = uuidv4();
    const now = new Date().toISOString();
    
    const note: Note = {
      id,
      user_id: '',
      title: noteData.title || '',
      content: noteData.content || '',
      color: noteData.color || 'default',
      is_pinned: noteData.is_pinned || false,
      is_archived: noteData.is_archived || false,
      is_trashed: false,
      is_checklist: noteData.is_checklist || false,
      checklist_items: noteData.checklist_items || [],
      position: 0,
      labels: noteData.labels || [],
      created_at: now,
      updated_at: now,
      version: 1,
      _syncStatus: 'pending',
    };

    // Add to local state immediately
    set(state => ({ notes: [note, ...state.notes] }));

    // Save to local DB
    await notesDB.put(note);

    // Queue sync change
    await syncService.queueChange({
      id,
      action: 'create',
      title: note.title,
      content: note.content,
      color: note.color,
      is_pinned: note.is_pinned,
      is_checklist: note.is_checklist,
      checklist_items: note.checklist_items,
      label_ids: note.labels.map(l => l.id),
      version: 1,
      updated_at: now,
    });

    // Try to sync if online
    if (get().isOnline) {
      try {
        const created = await notesApi.create(note);
        created._syncStatus = 'synced';
        await notesDB.put(created);
        set(state => ({
          notes: state.notes.map(n => n.id === id ? created : n),
        }));
        return created;
      } catch (error) {
        console.error('Failed to create note on server:', error);
      }
    }

    return note;
  },

  updateNote: async (id: string, updates: Partial<Note>) => {
    const now = new Date().toISOString();
    const existingNote = get().notes.find(n => n.id === id);
    if (!existingNote) return;

    const updatedNote: Note = {
      ...existingNote,
      ...updates,
      updated_at: now,
      version: (existingNote.version || 1) + 1,
      _syncStatus: 'pending',
    };

    // Update local state immediately
    set(state => ({
      notes: state.notes.map(n => n.id === id ? updatedNote : n),
      selectedNote: state.selectedNote?.id === id ? updatedNote : state.selectedNote,
    }));

    // Save to local DB
    await notesDB.put(updatedNote);

    // Queue sync change
    await syncService.queueChange({
      id,
      action: 'update',
      ...updates,
      version: existingNote.version || 1,
      updated_at: now,
    });

    // Try to sync if online
    if (get().isOnline) {
      try {
        const updated = await notesApi.update(id, updates);
        updated._syncStatus = 'synced';
        await notesDB.put(updated);
        set(state => ({
          notes: state.notes.map(n => n.id === id ? updated : n),
          selectedNote: state.selectedNote?.id === id ? updated : state.selectedNote,
        }));
      } catch (error) {
        console.error('Failed to update note on server:', error);
      }
    }
  },

  deleteNote: async (id: string) => {
    // Remove from local state
    set(state => ({
      notes: state.notes.filter(n => n.id !== id),
      selectedNote: state.selectedNote?.id === id ? null : state.selectedNote,
    }));

    // Remove from local DB
    await notesDB.delete(id);

    // Queue sync change
    await syncService.queueChange({
      id,
      action: 'delete',
      version: 0,
      updated_at: new Date().toISOString(),
    });

    // Try to sync if online
    if (get().isOnline) {
      try {
        await notesApi.delete(id);
      } catch (error) {
        console.error('Failed to delete note on server:', error);
      }
    }
  },

  createLabel: async (name: string) => {
    if (get().isOnline) {
      const label = await labelsApi.create(name);
      await labelsDB.put(label);
      set(state => ({ labels: [...state.labels, label] }));
      return label;
    } else {
      const label: Label = {
        id: uuidv4(),
        user_id: '',
        name,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      await labelsDB.put(label);
      set(state => ({ labels: [...state.labels, label] }));
      return label;
    }
  },

  updateLabel: async (id: string, name: string) => {
    if (get().isOnline) {
      const updated = await labelsApi.update(id, name);
      await labelsDB.put(updated);
      set(state => ({
        labels: state.labels.map(l => l.id === id ? updated : l),
      }));
    } else {
      const existing = await labelsDB.get(id);
      if (existing) {
        existing.name = name;
        existing.updated_at = new Date().toISOString();
        await labelsDB.put(existing);
        set(state => ({
          labels: state.labels.map(l => l.id === id ? existing : l),
        }));
      }
    }
  },

  deleteLabel: async (id: string) => {
    if (get().isOnline) {
      await labelsApi.delete(id);
    }
    await labelsDB.delete(id);
    set(state => ({
      labels: state.labels.filter(l => l.id !== id),
      navSection: state.navSection === id ? 'notes' : state.navSection,
    }));
  },

  setSelectedNote: (note: Note | null) => set({ selectedNote: note }),
  setViewMode: (mode: ViewMode) => set({ viewMode: mode }),
  setNavSection: (section: NavSection) => {
    set({ navSection: section, searchQuery: '' });
    get().fetchNotes();
  },
  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
    get().fetchNotes();
  },

  sync: async () => {
    const result = await syncService.sync();
    if (result.success) {
      if (result.conflicts.length > 0) {
        set({ conflicts: result.conflicts });
      }
      // Refresh notes after sync
      await get().fetchNotes();
    }
    const pendingCount = await syncService.getPendingCount();
    set({ pendingCount });
  },

  resolveConflict: async (noteId: string, keepLocal: boolean) => {
    const conflict = get().conflicts.find(c => c.note_id === noteId);
    if (conflict) {
      await syncService.resolveConflict(noteId, keepLocal, conflict.server_note);
      set(state => ({
        conflicts: state.conflicts.filter(c => c.note_id !== noteId),
      }));
      await get().fetchNotes();
    }
  },

  setOnline: (online: boolean) => {
    set({ isOnline: online });
    if (online) {
      // Sync when coming back online
      get().sync();
    }
  },

  emptyTrash: async () => {
    if (get().isOnline) {
      await notesApi.emptyTrash();
    }
    // Remove all trashed notes from local DB
    const allNotes = await notesDB.getAll();
    for (const note of allNotes) {
      if (note.is_trashed) {
        await notesDB.delete(note.id);
      }
    }
    set(state => ({
      notes: state.notes.filter(n => !n.is_trashed),
    }));
  },
}));

// Listen for online/offline events
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    useNotesStore.getState().setOnline(true);
  });
  window.addEventListener('offline', () => {
    useNotesStore.getState().setOnline(false);
  });
}

