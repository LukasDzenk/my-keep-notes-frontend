import { useState, useRef } from 'react';
import { importApi } from '@/lib/api';
import { useNotesStore } from '@/store/notesStore';
import { ImportResult } from '@/types';
import { CloseIcon, UploadIcon } from './Icons';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ImportModal({ isOpen, onClose }: ImportModalProps) {
  const { fetchNotes, fetchLabels } = useNotesStore();
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.zip')) {
      setError('Please select a .zip file from Google Takeout');
      return;
    }

    setIsUploading(true);
    setError('');
    setResult(null);

    try {
      const importResult = await importApi.googleKeep(file);
      setResult(importResult);
      // Refresh notes and labels after import
      await fetchNotes();
      await fetchLabels();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleClose = () => {
    setResult(null);
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[500px] bg-white rounded-lg shadow-xl animate-scale-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-google-gray-200">
          <h2 className="text-xl font-google-sans font-medium text-google-gray-900">
            Import from Google Keep
          </h2>
          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-google-gray-100"
          >
            <CloseIcon className="w-5 h-5 text-google-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {result ? (
            // Results view
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-green-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-medium text-google-gray-900">Import Complete</h3>
                  <p className="text-sm text-google-gray-600">
                    {result.imported_notes} of {result.total_notes} notes imported
                  </p>
                </div>
              </div>

              {result.labels.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-google-gray-700 mb-2">Labels imported:</h4>
                  <div className="flex flex-wrap gap-1">
                    {result.labels.map(label => (
                      <span
                        key={label}
                        className="px-2 py-1 text-xs bg-google-gray-100 rounded-full text-google-gray-600"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.errors.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-google-red mb-2">Errors:</h4>
                  <ul className="text-sm text-google-gray-600 list-disc list-inside">
                    {result.errors.slice(0, 5).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                    {result.errors.length > 5 && (
                      <li>...and {result.errors.length - 5} more</li>
                    )}
                  </ul>
                </div>
              )}

              <button
                onClick={handleClose}
                className="w-full py-2 px-4 bg-google-blue text-white font-medium rounded hover:bg-google-blue-hover transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            // Upload view
            <div>
              <div className="mb-6">
                <h3 className="font-medium text-google-gray-900 mb-2">
                  How to export from Google Keep:
                </h3>
                <ol className="text-sm text-google-gray-600 space-y-2 list-decimal list-inside">
                  <li>
                    Go to{' '}
                    <a
                      href="https://takeout.google.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-google-blue hover:underline"
                    >
                      takeout.google.com
                    </a>
                  </li>
                  <li>Click "Deselect all"</li>
                  <li>Find and select "Keep" only</li>
                  <li>Click "Next step" and "Create export"</li>
                  <li>Download the .zip file when ready</li>
                  <li>Upload the .zip file here</li>
                </ol>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".zip"
                onChange={handleFileSelect}
                className="hidden"
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="w-full py-4 border-2 border-dashed border-google-gray-300 rounded-lg hover:border-google-blue hover:bg-google-blue/5 transition-colors flex flex-col items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isUploading ? (
                  <>
                    <div className="w-8 h-8 border-4 border-google-gray-200 border-t-google-blue rounded-full animate-spin" />
                    <span className="text-google-gray-600">Importing...</span>
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-8 h-8 text-google-gray-400" />
                    <span className="text-google-gray-600">
                      Click to upload .zip file
                    </span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

