
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { UploadIcon, XCircleIcon, EyeIcon } from './icons/Icons';

interface ImageUploaderProps {
  images: File[];
  onImagesUpload: (files: File[]) => void;
  onRemoveImage: (index: number) => void;
  onImageClick: (index: number) => void;
  disabled?: boolean;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ 
  images, 
  onImagesUpload,
  onRemoveImage,
  onImageClick,
  disabled = false 
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const imagePreviews = useMemo(() => {
    return images.map(file => URL.createObjectURL(file));
  }, [images]);
  
  useEffect(() => {
    return () => {
      imagePreviews.forEach(url => URL.revokeObjectURL(url));
    }
  }, [imagePreviews]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (files) {
      const imageFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
      onImagesUpload(imageFiles);
    }
  }, [onImagesUpload]);

  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);
  
  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (!disabled) {
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        handleFiles(files);
      }
    }
  }, [disabled, handleFiles]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    // Reset the input value to allow re-uploading the same file
    e.target.value = '';
  };
  
  const uploaderClasses = useMemo(() => {
    let base = "relative block w-full border-2 border-dashed rounded-lg p-12 text-center transition-colors duration-300 ease-in-out";
    if (disabled) {
      return `${base} border-slate-300 bg-slate-100 cursor-not-allowed`;
    }
    if (isDragging) {
      return `${base} border-indigo-500 bg-indigo-50`;
    }
    return `${base} border-slate-300 hover:border-indigo-400 bg-white`;
  }, [isDragging, disabled]);

  return (
    <div>
      {imagePreviews.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
          {imagePreviews.map((src, index) => (
            <div key={`${images[index]?.name}-${index}`} className="relative group aspect-square">
              <img src={src} alt={`Preview ${index + 1}`} className="rounded-lg object-cover w-full h-full shadow-sm" />
              
              <button 
                onClick={() => !disabled && onImageClick(index)}
                className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg cursor-pointer disabled:cursor-not-allowed"
                aria-label="View full size"
                disabled={disabled}
              >
                  <EyeIcon className="w-8 h-8 text-white" />
              </button>

              <button 
                  onClick={() => onRemoveImage(index)}
                  disabled={disabled}
                  className="absolute top-1 right-1 z-10 bg-white/70 rounded-full p-0.5 text-slate-700 hover:text-red-600 hover:bg-white disabled:opacity-50 transition-all duration-200 opacity-0 group-hover:opacity-100"
                  aria-label="Remove image"
                >
                  <XCircleIcon className="w-6 h-6" />
                </button>
            </div>
          ))}
        </div>
      )}

      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={uploaderClasses}
      >
        <input
          type="file"
          id="file-upload"
          className="absolute w-0 h-0 opacity-0"
          onChange={handleFileChange}
          accept="image/*"
          multiple
          disabled={disabled}
        />
        <label htmlFor="file-upload" className={`flex flex-col items-center justify-center space-y-2 ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
          <UploadIcon className="w-12 h-12 text-slate-400" />
          <span className="font-semibold text-indigo-600">Click to add more photos</span>
          <span className="text-slate-500">or drag and drop</span>
        </label>
      </div>
    </div>
  );
};
