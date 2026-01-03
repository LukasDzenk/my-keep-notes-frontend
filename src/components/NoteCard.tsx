import { useState } from 'react';
import { Note } from '@/types';
import { useNotesStore } from '@/store/notesStore';
import {
  PinIcon,
  PinFilledIcon,
  ArchiveIcon,
  UnarchiveIcon,
  TrashIcon,
  RestoreIcon,
  DeleteForeverIcon,
  PaletteIcon,
  MoreVertIcon,
} from './Icons';
import ColorPicker from './ColorPicker';

interface NoteCardProps {
  note: Note;
}

export default function NoteCard({ note }: NoteCardProps) {
  const { setSelectedNote, updateNote, deleteNote, navSection } = useNotesStore();
  const [showActions, setShowActions] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const handlePin = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateNote(note.id, { is_pinned: !note.is_pinned });
  };

  const handleArchive = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateNote(note.id, { is_archived: !note.is_archived });
  };

  const handleTrash = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateNote(note.id, { is_trashed: true });
  };

  const handleRestore = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateNote(note.id, { is_trashed: false });
  };

  const handleDeleteForever = (e: React.MouseEvent) => {
    e.stopPropagation();
    deleteNote(note.id);
  };

  const isInTrash = navSection === 'trash' || note.is_trashed;

  return (
    <div
      onClick={() => !isInTrash && setSelectedNote(note)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => {
        setShowActions(false);
        setShowColorPicker(false);
        setShowMoreMenu(false);
      }}
      className={`relative rounded-lg border border-google-gray-300 overflow-hidden cursor-pointer transition-shadow hover:shadow-note-hover note-color-${note.color} ${
        note._syncStatus === 'pending' ? 'border-l-4 border-l-google-yellow' : ''
      } ${note._syncStatus === 'conflict' ? 'border-l-4 border-l-google-red' : ''}`}
    >
      {/* Pin button */}
      {!isInTrash && (
        <button
          onClick={handlePin}
          className={`absolute top-1 right-1 p-2 rounded-full hover:bg-black/10 transition-opacity ${
            showActions || note.is_pinned ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {note.is_pinned ? (
            <PinFilledIcon className="w-5 h-5 text-google-gray-700" />
          ) : (
            <PinIcon className="w-5 h-5 text-google-gray-600" />
          )}
        </button>
      )}

      {/* Content */}
      <div className="p-3 min-h-[60px]">
        {note.title && (
          <h3 className="font-medium text-google-gray-800 mb-1 line-clamp-2">
            {note.title}
          </h3>
        )}
        
        {note.is_checklist ? (
          <div className="space-y-1">
            {note.checklist_items.slice(0, 5).map(item => (
              <div key={item.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={item.isChecked}
                  readOnly
                  className="w-4 h-4 pointer-events-none"
                />
                <span className={item.isChecked ? 'line-through text-google-gray-500' : 'text-google-gray-700'}>
                  {item.text}
                </span>
              </div>
            ))}
            {note.checklist_items.length > 5 && (
              <div className="text-sm text-google-gray-500">
                +{note.checklist_items.length - 5} more items
              </div>
            )}
          </div>
        ) : (
          note.content && (
            <p className="text-sm text-google-gray-700 whitespace-pre-wrap line-clamp-6">
              {note.content}
            </p>
          )
        )}

        {/* Labels */}
        {note.labels && note.labels.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {note.labels.map(label => (
              <span
                key={label.id}
                className="px-2 py-0.5 text-xs bg-black/5 rounded-full text-google-gray-600"
              >
                {label.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action bar */}
      <div
        className={`flex items-center justify-between px-1 py-1 transition-opacity ${
          showActions ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {isInTrash ? (
          // Trash actions
          <div className="flex items-center gap-1">
            <button
              onClick={handleRestore}
              className="p-2 rounded-full hover:bg-black/10"
              title="Restore"
            >
              <RestoreIcon className="w-4 h-4 text-google-gray-600" />
            </button>
            <button
              onClick={handleDeleteForever}
              className="p-2 rounded-full hover:bg-black/10"
              title="Delete forever"
            >
              <DeleteForeverIcon className="w-4 h-4 text-google-gray-600" />
            </button>
          </div>
        ) : (
          // Normal actions
          <div className="flex items-center gap-1">
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowColorPicker(!showColorPicker);
                }}
                className="p-2 rounded-full hover:bg-black/10"
                title="Background color"
              >
                <PaletteIcon className="w-4 h-4 text-google-gray-600" />
              </button>
              {showColorPicker && (
                <ColorPicker
                  selectedColor={note.color}
                  onSelect={(color) => {
                    updateNote(note.id, { color });
                    setShowColorPicker(false);
                  }}
                  onClose={() => setShowColorPicker(false)}
                />
              )}
            </div>

            <button
              onClick={handleArchive}
              className="p-2 rounded-full hover:bg-black/10"
              title={note.is_archived ? 'Unarchive' : 'Archive'}
            >
              {note.is_archived ? (
                <UnarchiveIcon className="w-4 h-4 text-google-gray-600" />
              ) : (
                <ArchiveIcon className="w-4 h-4 text-google-gray-600" />
              )}
            </button>

            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMoreMenu(!showMoreMenu);
                }}
                className="p-2 rounded-full hover:bg-black/10"
                title="More"
              >
                <MoreVertIcon className="w-4 h-4 text-google-gray-600" />
              </button>
              {showMoreMenu && (
                <div className="absolute bottom-full left-0 mb-1 py-1 bg-white rounded shadow-lg border border-google-gray-200 min-w-[120px] z-10">
                  <button
                    onClick={handleTrash}
                    className="w-full px-4 py-2 text-left text-sm text-google-gray-700 hover:bg-google-gray-100"
                  >
                    Delete note
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

