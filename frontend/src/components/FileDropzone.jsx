import React, { useRef, useState } from 'react';
import { Upload, FileCheck } from 'lucide-react';

/**
 * Reusable drag-and-drop file upload zone with extension and size validation.
 */
export const FileDropzone = ({
  file,
  onFileSelect,
  onError,
  accept = '.pdf',
  maxMB = 10,
  label = 'Seret & lepas file ke sini, atau klik untuk memilih',
  sublabel,
  className = '',
}) => {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const validateAndSelect = (selectedFile) => {
    if (!selectedFile) return;

    if (accept) {
      const allowedExts = accept
        .split(',')
        .map((ext) => ext.trim().toLowerCase())
        .filter(Boolean);
      const fileName = selectedFile.name.toLowerCase();
      const matchesExt = allowedExts.some((ext) => fileName.endsWith(ext));
      if (allowedExts.length > 0 && !matchesExt) {
        onError?.(`Format file harus berupa ${allowedExts.join(', ')}.`);
        return;
      }
    }

    if (maxMB && selectedFile.size > maxMB * 1024 * 1024) {
      onError?.(`Ukuran file tidak boleh melebihi ${maxMB}MB.`);
      return;
    }

    onError?.('');
    onFileSelect(selectedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer?.files?.[0];
    if (droppedFile) {
      validateAndSelect(droppedFile);
    }
  };

  const handleInputChange = (e) => {
    const selectedFile = e.target.files?.[0];
    validateAndSelect(selectedFile);
    e.target.value = '';
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragEnter={handleDragOver}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer select-none ${
        isDragging
          ? 'border-[#00529C] bg-blue-50/80 ring-4 ring-blue-500/15'
          : 'border-slate-200 hover:border-[#00529C] bg-slate-50/50 hover:bg-blue-50/30'
      } ${className}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleInputChange}
        className="hidden"
      />
      <div className="space-y-2 pointer-events-none">
        <div
          className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center transition-colors ${
            isDragging
              ? 'bg-[#00529C] text-white'
              : file
                ? 'bg-emerald-100 text-emerald-600'
                : 'bg-blue-50 text-slate-500'
          }`}
        >
          {file ? <FileCheck className="w-5 h-5" /> : <Upload className="w-5 h-5" />}
        </div>

        {file ? (
          <div>
            <p className="text-xs font-bold text-emerald-700 break-all">{file.name}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {(file.size / 1024 / 1024).toFixed(2)} MB • Seret file lain atau klik untuk mengganti
            </p>
          </div>
        ) : (
          <div>
            <p className="text-xs font-semibold text-slate-700">
              {isDragging ? 'Lepaskan file di sini...' : label}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {sublabel || `Format: ${accept} (Maks. ${maxMB}MB)`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
