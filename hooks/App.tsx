
import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ListingResult } from './components/ListingResult';
import { generateListing, generateStudioMockup } from './services/geminiService';
import { Header } from './components/Header';
import { LoadingSpinner } from './components/LoadingSpinner';
import { ImageLightbox } from './components/ImageLightbox';

const App: React.FC = () => {
  const [images, setImages] = useState<File[]>([]);
  const [listingData, setListingData] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [groundingChunks, setGroundingChunks] = useState<any[]>([]);

  // State for the lightbox
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  const handleImageUpload = (files: File[]) => {
    setImages(prevFiles => [...prevFiles, ...files]);
    setListingData(null);
    setError(null);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages(prevImages => prevImages.filter((_, index) => index !== indexToRemove));
  };

  const handleGenerateListing = useCallback(async () => {
    if (images.length === 0) {
      setError('Please upload at least one image.');
      return;
    }

    setIsLoading(true);
    setLoadingMessage("Generating your listing...");
    setError(null);
    setListingData(null);
    setGroundingChunks([]);

    try {
      // Step 1: Generate Text Analysis
      const result = await generateListing(images);
      if (!result || !result.text) {
        throw new Error('Received an empty response from the AI.');
      }
      setListingData(result.text);
      if (result.groundingChunks) {
        setGroundingChunks(result.groundingChunks);
      }

      // Step 2: Automatically Enhance Photos in parallel for robustness and consistency
      setLoadingMessage("Applying consistent photo enhancements...");
      const enhancementPromises = images.map(image => generateStudioMockup(image));
      const enhancedImages = await Promise.all(enhancementPromises);


      // Replace original images with the new, enhanced ones
      setImages(enhancedImages);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [images]);
  
  // Handlers for the lightbox
  const openLightbox = (index: number) => {
    setSelectedImageIndex(index);
    setIsLightboxOpen(true);
  };

  const closeLightbox = () => {
    setIsLightboxOpen(false);
  };

  const nextImage = () => {
    setSelectedImageIndex((prevIndex) => (prevIndex + 1) % images.length);
  };

  const prevImage = () => {
    setSelectedImageIndex((prevIndex) => (prevIndex - 1 + images.length) % images.length);
  };

  const isBusy = isLoading;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-900 mb-1">Upload Product Photos</h2>
            <p className="text-slate-600 mb-6">Add images of your item. Professional studio backgrounds will be applied automatically when you generate the listing.</p>
            <ImageUploader 
              images={images}
              onImagesUpload={handleImageUpload}
              onRemoveImage={handleRemoveImage}
              onImageClick={openLightbox}
              disabled={isBusy}
            />
            
            <div className="mt-6 text-center">
              <button
                onClick={handleGenerateListing}
                disabled={images.length === 0 || isBusy}
                className="w-full md:w-auto bg-indigo-600 text-white font-semibold py-3 px-8 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-indigo-300 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:scale-100"
              >
                {isLoading ? 'Processing...' : 'Generate Listing'}
              </button>
            </div>
          </div>

          {isLoading && <LoadingSpinner message={loadingMessage} />}
          
          {error && (
            <div className="mt-8 bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-lg" role="alert">
              <p className="font-bold">Error</p>
              <p>{error}</p>
            </div>
          )}

          {listingData && (
            <div className="mt-8">
              <ListingResult markdownContent={listingData} groundingChunks={groundingChunks} />
            </div>
          )}
        </div>
      </main>
      
      {isLightboxOpen && images.length > 0 && (
        <ImageLightbox
          images={images}
          currentIndex={selectedImageIndex}
          onClose={closeLightbox}
          onNext={nextImage}
          onPrev={prevImage}
        />
      )}
    </div>
  );
};

export default App;
