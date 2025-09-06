'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import CustomPopup from './CustomPopup';

interface PopupContextType {
  showSuccess: (title: string, message: string, onConfirm?: () => void) => void;
  showError: (title: string, message: string, onConfirm?: () => void) => void;
  showWarning: (title: string, message: string, onConfirm?: () => void) => void;
  showInfo: (title: string, message: string, onConfirm?: () => void) => void;
}

const PopupContext = createContext<PopupContextType | undefined>(undefined);

export const usePopup = (): PopupContextType => {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error('usePopup must be used within a PopupProvider');
  }
  return context;
};

interface PopupState {
  isVisible: boolean;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  onConfirm?: () => void;
}

interface PopupProviderProps {
  children: ReactNode;
}

export const PopupProvider: React.FC<PopupProviderProps> = ({ children }) => {
  const [popup, setPopup] = useState<PopupState>({
    isVisible: false,
    type: 'info',
    title: '',
    message: '',
  });

  const showPopup = (type: PopupState['type'], title: string, message: string, onConfirm?: () => void) => {
    setPopup({
      isVisible: true,
      type,
      title,
      message,
      onConfirm,
    });
  };

  const hidePopup = () => {
    setPopup(prev => ({ ...prev, isVisible: false }));
  };

  const handleConfirm = () => {
    if (popup.onConfirm) {
      popup.onConfirm();
    }
    hidePopup();
  };

  const contextValue: PopupContextType = {
    showSuccess: (title, message, onConfirm) => showPopup('success', title, message, onConfirm),
    showError: (title, message, onConfirm) => showPopup('error', title, message, onConfirm),
    showWarning: (title, message, onConfirm) => showPopup('warning', title, message, onConfirm),
    showInfo: (title, message, onConfirm) => showPopup('info', title, message, onConfirm),
  };

  return (
    <PopupContext.Provider value={contextValue}>
      {children}
      <CustomPopup
        isVisible={popup.isVisible}
        type={popup.type}
        title={popup.title}
        message={popup.message}
        onConfirm={handleConfirm}
        onCancel={hidePopup}
      />
    </PopupContext.Provider>
  );
};
