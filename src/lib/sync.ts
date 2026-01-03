import { v4 as uuidv4 } from 'uuid';
import { syncApi } from './api';
import { notesDB, pendingChangesDB, syncMetaDB, labelsDB } from './db';
import { Note, NoteChange, Conflict } from '@/types';

// Get or create client ID
function getClientId(): string {
  let clientId = localStorage.getItem('clientId');
  if (!clientId) {
    clientId = uuidv4();
    localStorage.setItem('clientId', clientId);
  }
  return clientId;
}

export interface SyncResult {
  success: boolean;
  conflicts: Conflict[];
  error?: string;
}

// Sync service
export const syncService = {
  isOnline: () => navigator.onLine,

  // Add a change to the pending queue
  async queueChange(change: NoteChange): Promise<void> {
    // Also update local DB immediately
    if (change.action === 'delete') {
      await notesDB.delete(change.id);
    } else {
      const existingNote = await notesDB.get(change.id);
      const updatedNote: Note = {
        id: change.id,
        user_id: existingNote?.user_id || '',
        title: change.title ?? existingNote?.title ?? '',
        content: change.content ?? existingNote?.content ?? '',
        color: change.color ?? existingNote?.color ?? 'default',
        is_pinned: change.is_pinned ?? existingNote?.is_pinned ?? false,
        is_archived: change.is_archived ?? existingNote?.is_archived ?? false,
        is_trashed: change.is_trashed ?? existingNote?.is_trashed ?? false,
        is_checklist: change.is_checklist ?? existingNote?.is_checklist ?? false,
        checklist_items: change.checklist_items ?? existingNote?.checklist_items ?? [],
        position: change.position ?? existingNote?.position ?? 0,
        labels: existingNote?.labels ?? [],
        created_at: existingNote?.created_at ?? new Date().toISOString(),
        updated_at: change.updated_at,
        version: change.version,
        _syncStatus: 'pending',
      };
      await notesDB.put(updatedNote);
    }

    await pendingChangesDB.add(change);
  },

  // Perform sync with server
  async sync(): Promise<SyncResult> {
    if (!this.isOnline()) {
      return { success: false, conflicts: [], error: 'Offline' };
    }

    try {
      const clientId = getClientId();
      const lastSync = await syncMetaDB.get('lastSync') || '1970-01-01T00:00:00Z';
      const pendingChanges = await pendingChangesDB.getAll();

      const response = await syncApi.sync({
        client_id: clientId,
        last_sync: lastSync,
        changes: pendingChanges,
      });

      // Apply server changes to local DB
      for (const note of response.server_changes) {
        note._syncStatus = 'synced';
        await notesDB.put(note);
      }

      // Clear pending changes that were synced
      if (pendingChanges.length > 0 && response.conflicts.length === 0) {
        await pendingChangesDB.clear();
      }

      // Handle conflicts - mark notes as conflicted
      for (const conflict of response.conflicts) {
        const localNote = await notesDB.get(conflict.note_id);
        if (localNote) {
          localNote._syncStatus = 'conflict';
          await notesDB.put(localNote);
        }
      }

      // Update last sync time
      await syncMetaDB.set('lastSync', response.synced_at);

      return {
        success: true,
        conflicts: response.conflicts,
      };
    } catch (error) {
      return {
        success: false,
        conflicts: [],
        error: error instanceof Error ? error.message : 'Sync failed',
      };
    }
  },

  // Resolve a conflict by choosing a version
  async resolveConflict(noteId: string, keepLocal: boolean, serverNote?: Note): Promise<void> {
    if (keepLocal) {
      // Push local version again with higher version
      const localNote = await notesDB.get(noteId);
      if (localNote) {
        const change: NoteChange = {
          id: noteId,
          action: 'update',
          title: localNote.title,
          content: localNote.content,
          color: localNote.color,
          is_pinned: localNote.is_pinned,
          is_archived: localNote.is_archived,
          is_trashed: localNote.is_trashed,
          is_checklist: localNote.is_checklist,
          checklist_items: localNote.checklist_items,
          position: localNote.position,
          version: (serverNote?.version || localNote.version) + 1,
          updated_at: new Date().toISOString(),
        };
        await pendingChangesDB.add(change);
        localNote._syncStatus = 'pending';
        await notesDB.put(localNote);
      }
    } else if (serverNote) {
      // Accept server version
      serverNote._syncStatus = 'synced';
      await notesDB.put(serverNote);
      // Remove any pending changes for this note
      const pendingChanges = await pendingChangesDB.getAll();
      for (const change of pendingChanges) {
        if (change.id === noteId) {
          await pendingChangesDB.remove(change.id);
        }
      }
    }
  },

  // Full data refresh from server
  async fullRefresh(): Promise<void> {
    if (!this.isOnline()) return;

    try {
      const clientId = getClientId();
      const response = await syncApi.sync({
        client_id: clientId,
        last_sync: '1970-01-01T00:00:00Z',
        changes: [],
      });

      // Clear and repopulate
      await notesDB.clear();
      for (const note of response.server_changes) {
        note._syncStatus = 'synced';
        await notesDB.put(note);
      }

      await syncMetaDB.set('lastSync', response.synced_at);
    } catch (error) {
      console.error('Full refresh failed:', error);
    }
  },

  // Check for pending changes
  async hasPendingChanges(): Promise<boolean> {
    const changes = await pendingChangesDB.getAll();
    return changes.length > 0;
  },

  // Get pending changes count
  async getPendingCount(): Promise<number> {
    const changes = await pendingChangesDB.getAll();
    return changes.length;
  },
};

// Initialize client ID on load
getClientId();

