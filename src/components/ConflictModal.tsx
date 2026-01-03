import { Conflict } from '@/types';
import { useNotesStore } from '@/store/notesStore';
import { notesDB } from '@/lib/db';
import { useState, useEffect } from 'react';
import { Note } from '@/types';

interface ConflictModalProps {
  conflict: Conflict;
}

export default function ConflictModal({ conflict }: ConflictModalProps) {
  const { resolveConflict } = useNotesStore();
  const [localNote, setLocalNote] = useState<Note | null>(null);

  useEffect(() => {
    notesDB.get(conflict.note_id).then(note => {
      if (note) setLocalNote(note);
    });
  }, [conflict.note_id]);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-[800px] bg-white rounded-lg shadow-xl animate-scale-in">
        <div className="p-4 border-b border-google-gray-200">
          <h2 className="text-xl font-google-sans font-medium text-google-gray-900">
            Sync Conflict Detected
          </h2>
          <p className="text-sm text-google-gray-600 mt-1">
            This note was modified in two places. Choose which version to keep.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 p-4">
          {/* Local Version */}
          <div className="border border-google-gray-300 rounded-lg overflow-hidden">
            <div className="bg-google-yellow/20 px-3 py-2 font-medium text-google-gray-800 flex items-center justify-between">
              <span>Your Version</span>
              <span className="text-xs text-google-gray-500">
                v{localNote?.version || conflict.client_version}
              </span>
            </div>
            <div className={`p-3 min-h-[150px] note-color-${localNote?.color || 'default'}`}>
              <h3 className="font-medium text-google-gray-800 mb-1">
                {localNote?.title || '(No title)'}
              </h3>
              {localNote?.is_checklist ? (
                <ul className="text-sm text-google-gray-700">
                  {localNote.checklist_items.map(item => (
                    <li key={item.id} className="flex items-center gap-2">
                      <input type="checkbox" checked={item.isChecked} readOnly />
                      <span className={item.isChecked ? 'line-through' : ''}>
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-google-gray-700 whitespace-pre-wrap">
                  {localNote?.content || '(No content)'}
                </p>
              )}
            </div>
            <div className="px-3 py-2 bg-google-gray-50">
              <button
                onClick={() => resolveConflict(conflict.note_id, true)}
                className="w-full py-2 px-4 bg-google-blue text-white font-medium rounded hover:bg-google-blue-hover transition-colors"
              >
                Keep Your Version
              </button>
            </div>
          </div>

          {/* Server Version */}
          <div className="border border-google-gray-300 rounded-lg overflow-hidden">
            <div className="bg-google-blue/10 px-3 py-2 font-medium text-google-gray-800 flex items-center justify-between">
              <span>Server Version</span>
              <span className="text-xs text-google-gray-500">
                v{conflict.server_version}
              </span>
            </div>
            <div className={`p-3 min-h-[150px] note-color-${conflict.server_note.color}`}>
              <h3 className="font-medium text-google-gray-800 mb-1">
                {conflict.server_note.title || '(No title)'}
              </h3>
              {conflict.server_note.is_checklist ? (
                <ul className="text-sm text-google-gray-700">
                  {conflict.server_note.checklist_items.map(item => (
                    <li key={item.id} className="flex items-center gap-2">
                      <input type="checkbox" checked={item.isChecked} readOnly />
                      <span className={item.isChecked ? 'line-through' : ''}>
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-google-gray-700 whitespace-pre-wrap">
                  {conflict.server_note.content || '(No content)'}
                </p>
              )}
            </div>
            <div className="px-3 py-2 bg-google-gray-50">
              <button
                onClick={() => resolveConflict(conflict.note_id, false)}
                className="w-full py-2 px-4 bg-white border border-google-gray-300 text-google-gray-700 font-medium rounded hover:bg-google-gray-50 transition-colors"
              >
                Keep Server Version
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

