
import { useState, useEffect, useCallback } from 'react';

// Add type declarations for Google's global objects to satisfy TypeScript
declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

interface UseGooglePickerProps {
    apiKey: string;
    clientId: string;
    onFilesLoaded: (files: File[]) => void;
    onPickerLoading: () => void;
}

async function urlToFile(url: string, filename: string, mimeType: string): Promise<File> {
    try {
        // Use a proxy or server-side fetch if CORS issues arise.
        // For this implementation, we assume direct fetch is possible as picker URLs are often temporary and CORS-enabled.
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Failed to fetch image: ${response.statusText}`);
        }
        const blob = await response.blob();
        return new File([blob], filename, { type: mimeType });
    } catch (error) {
        console.error(`Error converting URL to file for ${filename}:`, error);
        // Return a placeholder or re-throw, depending on desired error handling.
        throw error;
    }
}

export const useGooglePicker = ({ apiKey, clientId, onFilesLoaded, onPickerLoading }: UseGooglePickerProps) => {
    const [isGapiLoaded, setIsGapiLoaded] = useState(false);
    const [isGsiLoaded, setIsGsiLoaded] = useState(false);
    const [tokenClient, setTokenClient] = useState<any>(null);

    useEffect(() => {
        const checkApis = () => {
            if (window.gapi) {
                window.gapi.load('picker', () => setIsGapiLoaded(true));
            }
            if (window.google) {
                setIsGsiLoaded(true);
            }
        };

        const interval = setInterval(() => {
            if (window.gapi && window.google) {
                checkApis();
                clearInterval(interval);
            }
        }, 100);

        return () => clearInterval(interval);
    }, []);

     useEffect(() => {
        if (isGsiLoaded && clientId) {
            const client = window.google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: 'https://www.googleapis.com/auth/photoslibrary.readonly',
                callback: (tokenResponse: any) => {
                    if (tokenResponse && tokenResponse.access_token) {
                        createPicker(tokenResponse.access_token);
                    }
                },
            });
            setTokenClient(client);
        }
    }, [isGsiLoaded, clientId]);


    const createPicker = useCallback((accessToken: string) => {
        const view = new window.google.picker.View(window.google.picker.ViewId.PHOTOS);
        view.setMimeTypes("image/png,image/jpeg,image/jpg,image/webp,image/gif");

        const picker = new window.google.picker.PickerBuilder()
            .addView(view)
            .setOAuthToken(accessToken)
            .setDeveloperKey(apiKey)
            .setCallback(pickerCallback)
            .build();
        picker.setVisible(true);
    }, [apiKey, onFilesLoaded]);
    
    const pickerCallback = useCallback(async (data: any) => {
        if (data.action === window.google.picker.Action.PICKED) {
            onPickerLoading();
            try {
                const files: File[] = await Promise.all(
                    data.docs.map((photo: any) => {
                        return urlToFile(photo.url, photo.name, photo.mimeType);
                    })
                );
                onFilesLoaded(files.filter(f => f)); // Filter out any failed conversions
            } catch (error) {
                console.error("Failed to process picked photos:", error);
                onFilesLoaded([]); // Clear any partial results on error
            }
        }
    }, [onFilesLoaded, onPickerLoading]);

    const openPicker = () => {
        if (tokenClient) {
            tokenClient.requestAccessToken({ prompt: 'consent' });
        } else {
            console.error('Google Identity Services client not initialized.');
        }
    };
    
    return { 
        openPicker,
        isReady: isGapiLoaded && isGsiLoaded && !!tokenClient,
    };
};
