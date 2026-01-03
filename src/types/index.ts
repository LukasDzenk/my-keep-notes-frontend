export interface User {
  id: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  isChecked: boolean;
}

export interface Label {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string;
  content: string;
  color: NoteColor;
  is_pinned: boolean;
  is_archived: boolean;
  is_trashed: boolean;
  trashed_at?: string;
  is_checklist: boolean;
  checklist_items: ChecklistItem[];
  position: number;
  labels: Label[];
  created_at: string;
  updated_at: string;
  version: number;
  client_id?: string;
  // Offline sync status
  _syncStatus?: 'synced' | 'pending' | 'conflict';
  _localVersion?: number;
}

export type NoteColor =
  | 'default'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'darkblue'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'gray';

export interface AuthResponse {
  token: string;
  expires_at: string;
  user: User;
}

export interface SyncRequest {
  client_id: string;
  last_sync: string;
  changes: NoteChange[];
}

export interface NoteChange {
  id: string;
  action: 'create' | 'update' | 'delete';
  title?: string;
  content?: string;
  color?: NoteColor;
  is_pinned?: boolean;
  is_archived?: boolean;
  is_trashed?: boolean;
  is_checklist?: boolean;
  checklist_items?: ChecklistItem[];
  label_ids?: string[];
  position?: number;
  version: number;
  updated_at: string;
}

export interface SyncResponse {
  server_changes: Note[];
  conflicts: Conflict[];
  synced_at: string;
}

export interface Conflict {
  note_id: string;
  client_version: number;
  server_version: number;
  server_note: Note;
}

export interface ImportResult {
  total_notes: number;
  imported_notes: number;
  skipped_notes: number;
  labels: string[];
  errors: string[];
}

export type ViewMode = 'grid' | 'list';
export type NavSection = 'notes' | 'reminders' | 'archive' | 'trash' | string;

