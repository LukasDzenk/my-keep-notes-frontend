import { useNotesStore } from '@/store/notesStore';
import NoteCard from './NoteCard';

export default function NoteGrid() {
  const { notes, viewMode, navSection, isLoading, emptyTrash } = useNotesStore();

  // Separate pinned and unpinned notes (only for notes view)
  const pinnedNotes = navSection === 'notes' ? notes.filter(note => note.is_pinned) : [];
  const unpinnedNotes = navSection === 'notes' ? notes.filter(note => !note.is_pinned) : notes;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="w-8 h-8 border-4 border-google-gray-200 border-t-google-yellow rounded-full animate-spin" />
      </div>
    );
  }

  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-google-gray-500">
        {navSection === 'trash' ? (
          <>
            <svg className="w-24 h-24 mb-4 opacity-50" viewBox="0 0 24 24" fill="currentColor">
              <path d="M15 4V3H9v1H4v2h1v13c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V6h1V4h-5zm2 15H7V6h10v13z" />
            </svg>
            <p className="text-lg">No notes in Trash</p>
          </>
        ) : navSection === 'archive' ? (
          <>
            <svg className="w-24 h-24 mb-4 opacity-50" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z" />
            </svg>
            <p className="text-lg">Your archived notes appear here</p>
          </>
        ) : (
          <>
            <svg className="w-24 h-24 mb-4 opacity-50" viewBox="0 0 24 24" fill="currentColor">
              <path d="M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7zm2.85 11.1l-.85.6V16h-4v-2.3l-.85-.6C7.8 12.16 7 10.63 7 9c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.63-.8 3.16-2.15 4.1z" />
            </svg>
            <p className="text-lg">Notes you add appear here</p>
          </>
        )}
      </div>
    );
  }

  // Trash view header with empty button
  const TrashHeader = navSection === 'trash' && notes.length > 0 && (
    <div className="mb-4 p-3 bg-google-gray-100 rounded-lg flex items-center justify-between">
      <span className="text-google-gray-600 text-sm">
        Notes in Trash are deleted after 7 days
      </span>
      <button
        onClick={emptyTrash}
        className="px-4 py-2 text-sm font-medium text-google-blue hover:bg-google-blue/10 rounded"
      >
        Empty Trash
      </button>
    </div>
  );

  return (
    <div>
      {TrashHeader}

      {/* Pinned notes section */}
      {pinnedNotes.length > 0 && (
        <div className="mb-6">
          <h2 className="text-xs font-medium text-google-gray-500 uppercase tracking-wider mb-2 px-2">
            Pinned
          </h2>
          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
            : 'flex flex-col gap-2'
          }>
            {pinnedNotes.map(note => (
              <NoteCard key={note.id} note={note} />
            ))}
          </div>
        </div>
      )}

      {/* Other notes section */}
      {unpinnedNotes.length > 0 && (
        <div>
          {pinnedNotes.length > 0 && navSection === 'notes' && (
            <h2 className="text-xs font-medium text-google-gray-500 uppercase tracking-wider mb-2 px-2">
              Others
            </h2>
          )}
          <div className={viewMode === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
            : 'flex flex-col gap-2'
          }>
            {unpinnedNotes.map(note => (
              <NoteCard key={note.id} note={note} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

