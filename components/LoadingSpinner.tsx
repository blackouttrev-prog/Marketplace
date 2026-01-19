
import React from 'react';

interface LoadingSpinnerProps {
  message?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ message }) => (
  <div className="mt-8 flex flex-col items-center justify-center p-8 bg-white rounded-2xl shadow-sm border border-slate-200">
    <div className="w-12 h-12 border-4 border-t-indigo-500 border-slate-200 rounded-full animate-spin"></div>
    <p className="mt-4 text-slate-600 font-medium">{message || 'Processing...'}</p>
    <p className="mt-1 text-sm text-slate-500">This can take a moment, please wait.</p>
  </div>
);
