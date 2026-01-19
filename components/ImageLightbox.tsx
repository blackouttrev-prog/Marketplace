
import React, { useEffect } from 'react';
import { XCircleIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon } from './icons/Icons';

interface ImageLightboxProps {
  images: File[];
  currentIndex: number;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({ images, currentIndex, onClose, onNext, onPrev }) => {
  const currentImage = images[currentIndex];
  // Create a memoized URL to avoid re-creating it on every render, but useEffect handles cleanup well enough here.
  const imageUrl = currentImage ? URL.createObjectURL(currentImage) : '';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (images.length > 1) {
        if (e.key === 'ArrowRight') onNext();
        if (e.key === 'ArrowLeft') onPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    
    // Cleanup function to revoke the object URL and remove event listener
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (imageUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [onClose, onNext, onPrev, imageUrl, images.length]);

  if (!currentImage) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = currentImage.name || 'edited-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Image Preview"
    >
      <div className="relative max-w-4xl max-h-full" onClick={(e) => e.stopPropagation()}>
        <img src={imageUrl} alt={`Full size preview of ${currentImage.name}`} className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl" />

        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 md:-top-4 md:-right-4 bg-white/90 rounded-full p-1 text-slate-700 hover:text-red-600 hover:bg-white transition-all transform hover:scale-110"
          aria-label="Close"
        >
          <XCircleIcon className="w-8 h-8" />
        </button>

        {images.length > 1 && (
          <>
            <button
              onClick={onPrev}
              className="absolute top-1/2 -translate-y-1/2 -left-4 md:-left-16 bg-white/90 rounded-full p-2 text-slate-700 hover:text-indigo-600 hover:bg-white transition-all transform hover:scale-110"
              aria-label="Previous image"
            >
              <ChevronLeftIcon className="w-6 h-6" />
            </button>
            <button
              onClick={onNext}
              className="absolute top-1/2 -translate-y-1/2 -right-4 md:-right-16 bg-white/90 rounded-full p-2 text-slate-700 hover:text-indigo-600 hover:bg-white transition-all transform hover:scale-110"
              aria-label="Next image"
            >
              <ChevronRightIcon className="w-6 h-6" />
            </button>
          </>
        )}
        
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm p-2 rounded-lg flex items-center gap-4">
            <button 
                onClick={handleDownload}
                className="flex items-center gap-2 text-white font-semibold text-sm px-4 py-2 rounded-md hover:bg-white/20 transition-colors"
            >
                <DownloadIcon className="w-5 h-5" />
                Download
            </button>
        </div>

      </div>
    </div>
  );
};
