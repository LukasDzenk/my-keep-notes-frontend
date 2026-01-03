import { useState } from 'react';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import NoteGrid from '@/components/NoteGrid';
import NoteEditor from '@/components/NoteEditor';
import NoteModal from '@/components/NoteModal';
import ConflictModal from '@/components/ConflictModal';
import { useNotesStore } from '@/store/notesStore';

export default function HomePage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { selectedNote, setSelectedNote, conflicts } = useNotesStore();

  return (
    <div className="min-h-screen bg-white">
      <Header onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />
      
      <div className="flex pt-16">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        
        <main className={`flex-1 transition-all duration-300 ${isSidebarOpen ? 'md:ml-64' : ''}`}>
          <div className="max-w-5xl mx-auto px-4 py-6">
            <NoteEditor />
            <NoteGrid />
          </div>
        </main>
      </div>

      {/* Note Modal */}
      {selectedNote && (
        <NoteModal
          note={selectedNote}
          onClose={() => setSelectedNote(null)}
        />
      )}

      {/* Conflict Resolution Modal */}
      {conflicts.length > 0 && (
        <ConflictModal conflict={conflicts[0]} />
      )}
    </div>
  );
}

