import { useState, useRef } from 'react';
import { useNotesStore } from '@/store/notesStore';
import { ChecklistItem, NoteColor } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import {
  CheckboxIcon,
  PaletteIcon,
  CloseIcon,
} from './Icons';
import ColorPicker from './ColorPicker';

export default function NoteEditor() {
  const { createNote, navSection } = useNotesStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [isChecklist, setIsChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [color, setColor] = useState<NoteColor>('default');
  const [showColorPicker, setShowColorPicker] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Don't show editor in archive or trash
  if (navSection === 'archive' || navSection === 'trash') {
    return null;
  }

  const handleClose = async () => {
    if (title.trim() || content.trim() || checklistItems.some(item => item.text.trim())) {
      await createNote({
        title: title.trim(),
        content: isChecklist ? '' : content.trim(),
        is_checklist: isChecklist,
        checklist_items: isChecklist ? checklistItems.filter(item => item.text.trim()) : [],
        color,
        is_pinned: false,
      });
    }

    // Reset form
    setTitle('');
    setContent('');
    setIsChecklist(false);
    setChecklistItems([]);
    setColor('default');
    setIsExpanded(false);
    setShowColorPicker(false);
  };

  const handleToggleChecklist = () => {
    if (!isChecklist) {
      // Convert content to checklist items
      const lines = content.split('\n').filter(line => line.trim());
      const items: ChecklistItem[] = lines.map((line, index) => ({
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
      // Convert checklist to content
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
      // Focus on new item after render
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
        // Focus previous item
        setTimeout(() => {
          const inputs = containerRef.current?.querySelectorAll('.checklist-input');
          if (inputs && inputs[Math.max(0, index - 1)]) {
            (inputs[Math.max(0, index - 1)] as HTMLInputElement).focus();
          }
        }, 0);
      }
    }
  };

  if (!isExpanded) {
    return (
      <div
        onClick={() => setIsExpanded(true)}
        className="max-w-[600px] mx-auto mb-8 px-4 py-3 rounded-lg border border-google-gray-300 shadow-note cursor-text"
      >
        <span className="text-google-gray-500">Take a note...</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`max-w-[600px] mx-auto mb-8 rounded-lg border border-google-gray-300 shadow-note-hover note-color-${color}`}
    >
      {/* Title input */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title"
        className="w-full px-4 py-3 bg-transparent text-lg font-medium placeholder-google-gray-500 outline-none"
        autoFocus
      />

      {/* Content or Checklist */}
      {isChecklist ? (
        <div className="px-4 pb-2">
          {checklistItems.map((item, index) => (
            <div key={item.id} className={`checklist-item flex items-center gap-2 py-1 ${item.isChecked ? 'checked' : ''}`}>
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
                className={`checklist-input flex-1 bg-transparent outline-none checklist-text ${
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
          className="w-full px-4 py-2 bg-transparent resize-none outline-none min-h-[60px]"
          rows={3}
        />
      )}

      {/* Actions bar */}
      <div className="flex items-center justify-between px-2 py-2 border-t border-google-gray-200/50">
        <div className="flex items-center gap-1">
          <button
            onClick={handleToggleChecklist}
            className={`p-2 rounded-full hover:bg-black/10 transition-colors ${isChecklist ? 'bg-black/10' : ''}`}
            title="Toggle checklist"
          >
            <CheckboxIcon className="w-5 h-5 text-google-gray-600" />
          </button>

          <div className="relative">
            <button
              onClick={() => setShowColorPicker(!showColorPicker)}
              className="p-2 rounded-full hover:bg-black/10 transition-colors"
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
        </div>

        <button
          onClick={handleClose}
          className="px-6 py-2 text-sm font-medium text-google-gray-700 hover:bg-black/5 rounded transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}

