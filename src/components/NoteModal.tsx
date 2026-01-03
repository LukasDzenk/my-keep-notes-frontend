import { useState, useEffect, useRef } from 'react';
import { Note, ChecklistItem } from '@/types';
import { useNotesStore } from '@/store/notesStore';
import { v4 as uuidv4 } from 'uuid';
import {
  PinIcon,
  PinFilledIcon,
  ArchiveIcon,
  TrashIcon,
  PaletteIcon,
  CheckboxIcon,
  CloseIcon,
} from './Icons';
import ColorPicker from './ColorPicker';

interface NoteModalProps {
  note: Note;
  onClose: () => void;
}

export default function NoteModal({ note, onClose }: NoteModalProps) {
  const { updateNote, labels } = useNotesStore();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [isChecklist, setIsChecklist] = useState(note.is_checklist);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>(note.checklist_items || []);
  const [color, setColor] = useState(note.color);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showLabelPicker, setShowLabelPicker] = useState(false);
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>(
    note.labels?.map(l => l.id) || []
  );
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSave();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [title, content, isChecklist, checklistItems, color, selectedLabelIds]);

  const handleSave = () => {
    const updates: Partial<Note> = {};
    
    if (title !== note.title) updates.title = title;
    if (content !== note.content) updates.content = content;
    if (color !== note.color) updates.color = color;
    if (isChecklist !== note.is_checklist) updates.is_checklist = isChecklist;
    if (JSON.stringify(checklistItems) !== JSON.stringify(note.checklist_items)) {
      updates.checklist_items = checklistItems;
    }

    // Update labels if changed
    const originalLabelIds = note.labels?.map(l => l.id) || [];
    if (JSON.stringify(selectedLabelIds.sort()) !== JSON.stringify(originalLabelIds.sort())) {
      updates.labels = labels.filter(l => selectedLabelIds.includes(l.id));
    }

    if (Object.keys(updates).length > 0) {
      updateNote(note.id, updates);
    }
    
    onClose();
  };

  const handlePin = () => {
    updateNote(note.id, { is_pinned: !note.is_pinned });
  };

  const handleArchive = () => {
    updateNote(note.id, { is_archived: !note.is_archived });
    onClose();
  };

  const handleTrash = () => {
    updateNote(note.id, { is_trashed: true });
    onClose();
  };

  const handleToggleChecklist = () => {
    if (!isChecklist) {
      const lines = content.split('\n').filter(line => line.trim());
      const items: ChecklistItem[] = lines.map((line) => ({
        id: uuidv4(),
        text: line,
        isChecked: false,
      }));
      if (items.length === 0) {
        items.push({ id: uuidv4(), text: '', isChecked: false });
      }
      setChecklistItems(items);
      setContent('');
    } else {
      const text = checklistItems.map(item => item.text).join('\n');
      setContent(text);
      setChecklistItems([]);
    }
    setIsChecklist(!isChecklist);
  };

  const handleChecklistItemChange = (id: string, text: string) => {
    setChecklistItems(items =>
      items.map(item => (item.id === id ? { ...item, text } : item))
    );
  };

  const handleChecklistItemToggle = (id: string) => {
    setChecklistItems(items =>
      items.map(item => (item.id === id ? { ...item, isChecked: !item.isChecked } : item))
    );
  };

  const handleChecklistItemKeyDown = (e: React.KeyboardEvent, id: string, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const newItem: ChecklistItem = { id: uuidv4(), text: '', isChecked: false };
      setChecklistItems(items => [
        ...items.slice(0, index + 1),
        newItem,
        ...items.slice(index + 1),
      ]);
      setTimeout(() => {
        const inputs = containerRef.current?.querySelectorAll('.checklist-input');
        if (inputs && inputs[index + 1]) {
          (inputs[index + 1] as HTMLInputElement).focus();
        }
      }, 0);
    } else if (e.key === 'Backspace' && checklistItems.find(item => item.id === id)?.text === '') {
      e.preventDefault();
      if (checklistItems.length > 1) {
        setChecklistItems(items => items.filter(item => item.id !== id));
        setTimeout(() => {
          const inputs = containerRef.current?.querySelectorAll('.checklist-input');
          if (inputs && inputs[Math.max(0, index - 1)]) {
            (inputs[Math.max(0, index - 1)] as HTMLInputElement).focus();
          }
        }, 0);
      }
    }
  };

  const toggleLabel = (labelId: string) => {
    setSelectedLabelIds(ids =>
      ids.includes(labelId)
        ? ids.filter(id => id !== labelId)
        : [...ids, labelId]
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={handleSave}
    >
      <div
        ref={containerRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-[600px] rounded-lg shadow-xl note-color-${color} animate-scale-in`}
      >
        {/* Header with pin */}
        <div className="flex items-center justify-between p-2">
          <button
            onClick={handlePin}
            className="p-2 rounded-full hover:bg-black/10"
          >
            {note.is_pinned ? (
              <PinFilledIcon className="w-5 h-5 text-google-gray-700" />
            ) : (
              <PinIcon className="w-5 h-5 text-google-gray-600" />
            )}
          </button>
        </div>

        {/* Title */}
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="w-full px-4 py-2 bg-transparent text-lg font-medium placeholder-google-gray-500 outline-none"
        />

        {/* Content */}
        {isChecklist ? (
          <div className="px-4 pb-2 max-h-[300px] overflow-y-auto">
            {checklistItems.map((item, index) => (
              <div
                key={item.id}
                className={`checklist-item flex items-center gap-2 py-1 ${item.isChecked ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={item.isChecked}
                  onChange={() => handleChecklistItemToggle(item.id)}
                  className="w-4 h-4"
                />
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => handleChecklistItemChange(item.id, e.target.value)}
                  onKeyDown={(e) => handleChecklistItemKeyDown(e, item.id, index)}
                  placeholder="List item"
                  className={`checklist-input flex-1 bg-transparent outline-none ${
                    item.isChecked ? 'line-through text-google-gray-500' : ''
                  }`}
                />
              </div>
            ))}
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Take a note..."
            className="w-full px-4 py-2 bg-transparent resize-none outline-none min-h-[120px] max-h-[300px]"
          />
        )}

        {/* Labels */}
        {selectedLabelIds.length > 0 && (
          <div className="flex flex-wrap gap-1 px-4 pb-2">
            {labels
              .filter(l => selectedLabelIds.includes(l.id))
              .map(label => (
                <span
                  key={label.id}
                  className="px-2 py-0.5 text-xs bg-black/5 rounded-full text-google-gray-600 flex items-center gap-1"
                >
                  {label.name}
                  <button
                    onClick={() => toggleLabel(label.id)}
                    className="hover:bg-black/10 rounded-full"
                  >
                    <CloseIcon className="w-3 h-3" />
                  </button>
                </span>
              ))}
          </div>
        )}

        {/* Actions bar */}
        <div className="flex items-center justify-between px-2 py-2 border-t border-google-gray-200/50">
          <div className="flex items-center gap-1">
            <button
              onClick={handleToggleChecklist}
              className={`p-2 rounded-full hover:bg-black/10 ${isChecklist ? 'bg-black/10' : ''}`}
              title="Toggle checklist"
            >
              <CheckboxIcon className="w-5 h-5 text-google-gray-600" />
            </button>

            <div className="relative">
              <button
                onClick={() => setShowColorPicker(!showColorPicker)}
                className="p-2 rounded-full hover:bg-black/10"
                title="Background color"
              >
                <PaletteIcon className="w-5 h-5 text-google-gray-600" />
              </button>
              {showColorPicker && (
                <ColorPicker
                  selectedColor={color}
                  onSelect={(c) => {
                    setColor(c);
                    setShowColorPicker(false);
                  }}
                  onClose={() => setShowColorPicker(false)}
                />
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setShowLabelPicker(!showLabelPicker)}
                className="p-2 rounded-full hover:bg-black/10"
                title="Add label"
              >
                <svg className="w-5 h-5 text-google-gray-600" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.63 5.84C17.27 5.33 16.67 5 16 5L5 5.01C3.9 5.01 3 5.9 3 7v10c0 1.1.9 1.99 2 1.99L16 19c.67 0 1.27-.33 1.63-.84L22 12l-4.37-6.16z" />
                </svg>
              </button>
              {showLabelPicker && labels.length > 0 && (
                <div className="absolute bottom-full left-0 mb-1 py-1 bg-white rounded-lg shadow-lg border border-google-gray-200 min-w-[150px] z-20">
                  <div className="px-3 py-1 text-xs font-medium text-google-gray-500 uppercase">
                    Labels
                  </div>
                  {labels.map(label => (
                    <button
                      key={label.id}
                      onClick={() => toggleLabel(label.id)}
                      className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-google-gray-100"
                    >
                      <input
                        type="checkbox"
                        checked={selectedLabelIds.includes(label.id)}
                        readOnly
                        className="w-4 h-4"
                      />
                      {label.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handleArchive}
              className="p-2 rounded-full hover:bg-black/10"
              title="Archive"
            >
              <ArchiveIcon className="w-5 h-5 text-google-gray-600" />
            </button>

            <button
              onClick={handleTrash}
              className="p-2 rounded-full hover:bg-black/10"
              title="Delete"
            >
              <TrashIcon className="w-5 h-5 text-google-gray-600" />
            </button>
          </div>

          <button
            onClick={handleSave}
            className="px-6 py-2 text-sm font-medium text-google-gray-700 hover:bg-black/5 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

