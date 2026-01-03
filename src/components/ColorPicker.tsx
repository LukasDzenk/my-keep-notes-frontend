import { NoteColor } from '@/types';

interface ColorPickerProps {
  selectedColor: NoteColor;
  onSelect: (color: NoteColor) => void;
  onClose: () => void;
}

const colors: { color: NoteColor; label: string }[] = [
  { color: 'default', label: 'No color' },
  { color: 'red', label: 'Red' },
  { color: 'orange', label: 'Orange' },
  { color: 'yellow', label: 'Yellow' },
  { color: 'green', label: 'Green' },
  { color: 'teal', label: 'Teal' },
  { color: 'blue', label: 'Blue' },
  { color: 'darkblue', label: 'Dark blue' },
  { color: 'purple', label: 'Purple' },
  { color: 'pink', label: 'Pink' },
  { color: 'brown', label: 'Brown' },
  { color: 'gray', label: 'Gray' },
];

export default function ColorPicker({ selectedColor, onSelect, onClose }: ColorPickerProps) {
  return (
    <div
      className="absolute bottom-full left-0 mb-1 p-2 bg-white rounded-lg shadow-lg border border-google-gray-200 z-20"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="grid grid-cols-4 gap-1">
        {colors.map(({ color, label }) => (
          <button
            key={color}
            onClick={() => onSelect(color)}
            className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 note-color-${color} ${
              selectedColor === color
                ? 'border-google-blue'
                : 'border-transparent hover:border-google-gray-300'
            } ${color === 'default' ? 'bg-white border-google-gray-300' : ''}`}
            title={label}
          />
        ))}
      </div>
    </div>
  );
}

