
import React, { useState } from 'react';
import { useGooglePicker } from '../hooks/useGooglePicker';
import { GooglePhotosIcon } from './icons/Icons';

interface GooglePhotosButtonProps {
    onFilesLoaded: (files: File[]) => void;
    disabled?: boolean;
}

const GOOGLE_PICKER_API_KEY = process.env.GOOGLE_PICKER_API_KEY;
const GOOGLE_PICKER_CLIENT_ID = process.env.GOOGLE_PICKER_CLIENT_ID;

export const GooglePhotosButton: React.FC<GooglePhotosButtonProps> = ({ onFilesLoaded, disabled = false }) => {
    const [isImporting, setIsImporting] = useState(false);
    
    const isConfigured = !!(GOOGLE_PICKER_API_KEY && GOOGLE_PICKER_CLIENT_ID);

    const handleFilesLoaded = (files: File[]) => {
        onFilesLoaded(files);
        setIsImporting(false);
    };

    const { openPicker, isReady } = useGooglePicker({
        onFilesLoaded: handleFilesLoaded,
        onPickerLoading: () => setIsImporting(true),
        apiKey: GOOGLE_PICKER_API_KEY!,
        clientId: GOOGLE_PICKER_CLIENT_ID!,
    });

    const isDisabled = disabled || !isConfigured || !isReady || isImporting;
    const isLoading = isImporting || (isConfigured && !isReady);

    return (
        <div className="relative group text-center">
            <button
                type="button"
                onClick={openPicker}
                disabled={isDisabled}
                className="w-full md:w-auto inline-flex items-center justify-center gap-3 bg-white text-slate-700 font-semibold py-3 px-8 rounded-lg shadow-sm border border-slate-300 hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            >
                {isLoading ? (
                    <>
                        <div className="w-5 h-5 border-2 border-t-indigo-500 border-slate-200 rounded-full animate-spin"></div>
                        <span>Loading...</span>
                    </>
                ) : (
                    <>
                        <GooglePhotosIcon className="w-6 h-6" />
                        <span>Import from Google Photos</span>
                    </>
                )}
            </button>
            {!isConfigured && (
                 <div className="absolute bottom-full mb-2 hidden group-hover:block w-max max-w-xs mx-auto">
                    <div className="bg-slate-800 text-white text-xs rounded py-1 px-2">
                        Google Photos import is not configured.
                        <svg className="absolute text-slate-800 h-2 w-full left-0 top-full" x="0px" y="0px" viewBox="0 0 255 255"><polygon className="fill-current" points="0,0 127.5,127.5 255,0"/></svg>
                    </div>
                </div>
            )}
        </div>
    );
};
