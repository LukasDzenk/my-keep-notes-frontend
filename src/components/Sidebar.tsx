import { useState } from 'react';
import { useNotesStore } from '@/store/notesStore';
import {
  LightbulbIcon,
  BellIcon,
  EditIcon,
  ArchiveIcon,
  TrashIcon,
  LabelIcon,
  AddIcon,
  CloseIcon,
} from './Icons';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { labels, navSection, setNavSection, createLabel, updateLabel, deleteLabel } = useNotesStore();
  const [isEditingLabels, setIsEditingLabels] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [editingLabelName, setEditingLabelName] = useState('');

  const handleCreateLabel = async () => {
    if (newLabelName.trim()) {
      await createLabel(newLabelName.trim());
      setNewLabelName('');
    }
  };

  const handleUpdateLabel = async (id: string) => {
    if (editingLabelName.trim()) {
      await updateLabel(id, editingLabelName.trim());
    }
    setEditingLabelId(null);
    setEditingLabelName('');
  };

  const navItems = [
    { id: 'notes', label: 'Notes', icon: LightbulbIcon },
    { id: 'reminders', label: 'Reminders', icon: BellIcon },
  ];

  const bottomItems = [
    { id: 'archive', label: 'Archive', icon: ArchiveIcon },
    { id: 'trash', label: 'Trash', icon: TrashIcon },
  ];

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/20 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-16 left-0 h-[calc(100vh-64px)] bg-white z-30 transition-all duration-300 overflow-hidden ${
          isOpen ? 'w-64' : 'w-0 md:w-20 md:hover:w-64'
        }`}
      >
        <nav className="py-2 overflow-y-auto h-full">
          {/* Main nav items */}
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setNavSection(item.id);
                onClose();
              }}
              className={`w-full flex items-center gap-5 px-6 py-3 transition-colors group ${
                navSection === item.id
                  ? 'bg-google-yellow/30 rounded-r-full'
                  : 'hover:bg-google-gray-100 rounded-r-full'
              }`}
            >
              <item.icon className={`w-6 h-6 flex-shrink-0 ${
                navSection === item.id ? 'text-google-gray-800' : 'text-google-gray-600'
              }`} />
              <span className={`text-sm font-medium whitespace-nowrap ${
                navSection === item.id ? 'text-google-gray-800' : 'text-google-gray-700'
              }`}>
                {item.label}
              </span>
            </button>
          ))}

          {/* Labels section */}
          <div className="border-t border-google-gray-200 mt-2 pt-2">
            <div className="flex items-center justify-between px-6 py-2">
              <span className="text-xs font-medium text-google-gray-500 uppercase tracking-wider">
                Labels
              </span>
              <button
                onClick={() => setIsEditingLabels(!isEditingLabels)}
                className="p-1 rounded hover:bg-google-gray-100"
              >
                <EditIcon className="w-4 h-4 text-google-gray-500" />
              </button>
            </div>

            {/* Edit labels mode */}
            {isEditingLabels && (
              <div className="px-4 py-2">
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={newLabelName}
                    onChange={(e) => setNewLabelName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateLabel()}
                    placeholder="Create new label"
                    className="flex-1 px-2 py-1 text-sm border border-google-gray-300 rounded focus:outline-none focus:border-google-blue"
                  />
                  <button
                    onClick={handleCreateLabel}
                    className="p-1 rounded hover:bg-google-gray-100"
                  >
                    <AddIcon className="w-5 h-5 text-google-gray-600" />
                  </button>
                </div>

                {labels.map((label) => (
                  <div key={label.id} className="flex items-center gap-2 py-1">
                    {editingLabelId === label.id ? (
                      <>
                        <input
                          type="text"
                          value={editingLabelName}
                          onChange={(e) => setEditingLabelName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleUpdateLabel(label.id);
                            if (e.key === 'Escape') {
                              setEditingLabelId(null);
                              setEditingLabelName('');
                            }
                          }}
                          onBlur={() => handleUpdateLabel(label.id)}
                          autoFocus
                          className="flex-1 px-2 py-1 text-sm border border-google-gray-300 rounded focus:outline-none focus:border-google-blue"
                        />
                      </>
                    ) : (
                      <>
                        <LabelIcon className="w-4 h-4 text-google-gray-500" />
                        <span
                          className="flex-1 text-sm text-google-gray-700 cursor-pointer"
                          onClick={() => {
                            setEditingLabelId(label.id);
                            setEditingLabelName(label.name);
                          }}
                        >
                          {label.name}
                        </span>
                        <button
                          onClick={() => deleteLabel(label.id)}
                          className="p-1 rounded hover:bg-google-gray-100 opacity-0 group-hover:opacity-100"
                        >
                          <CloseIcon className="w-4 h-4 text-google-gray-500" />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Label nav items */}
            {!isEditingLabels &&
              labels.map((label) => (
                <button
                  key={label.id}
                  onClick={() => {
                    setNavSection(label.id);
                    onClose();
                  }}
                  className={`w-full flex items-center gap-5 px-6 py-3 transition-colors ${
                    navSection === label.id
                      ? 'bg-google-yellow/30 rounded-r-full'
                      : 'hover:bg-google-gray-100 rounded-r-full'
                  }`}
                >
                  <LabelIcon className={`w-6 h-6 flex-shrink-0 ${
                    navSection === label.id ? 'text-google-gray-800' : 'text-google-gray-600'
                  }`} />
                  <span className={`text-sm font-medium whitespace-nowrap ${
                    navSection === label.id ? 'text-google-gray-800' : 'text-google-gray-700'
                  }`}>
                    {label.name}
                  </span>
                </button>
              ))}
          </div>

          {/* Bottom nav items */}
          <div className="border-t border-google-gray-200 mt-2 pt-2">
            {bottomItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setNavSection(item.id);
                  onClose();
                }}
                className={`w-full flex items-center gap-5 px-6 py-3 transition-colors ${
                  navSection === item.id
                    ? 'bg-google-yellow/30 rounded-r-full'
                    : 'hover:bg-google-gray-100 rounded-r-full'
                }`}
              >
                <item.icon className={`w-6 h-6 flex-shrink-0 ${
                  navSection === item.id ? 'text-google-gray-800' : 'text-google-gray-600'
                }`} />
                <span className={`text-sm font-medium whitespace-nowrap ${
                  navSection === item.id ? 'text-google-gray-800' : 'text-google-gray-700'
                }`}>
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </nav>
      </aside>
    </>
  );
}

