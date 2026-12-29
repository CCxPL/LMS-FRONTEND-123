import React, { createContext, useContext, useState } from 'react';

interface LoaderContextType {
  showLoader: (text?: string) => void;
  hideLoader: () => void;
}

const LoaderContext = createContext<LoaderContextType | null>(null);

export const LoaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [text, setText] = useState('Loading...');

  const showLoader = (msg?: string) => {
    setText(msg || 'Loading...');
    setIsLoading(true);
  };

  const hideLoader = () => setIsLoading(false);

  return (
    <LoaderContext.Provider value={{ showLoader, hideLoader }}>
      {children}
      
      {isLoading && (
        <div
          className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-9999"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.9)' }}
        >
          <div className="flex flex-col items-center gap-4">
            <div
              className="w-10 h-10 border-4 rounded-full animate-spin"
              style={{ borderColor: '#e5e7eb', borderTopColor: '#000000' }}
            />
            <p className="text-sm font-medium" style={{ color: '#6b7280' }}>
              {text}
            </p>
          </div>
        </div>
      )}
    </LoaderContext.Provider>
  );
};

export const useLoader = () => {
  const context = useContext(LoaderContext);
  if (!context) throw new Error('useLoader must be within LoaderProvider');
  return context;
};