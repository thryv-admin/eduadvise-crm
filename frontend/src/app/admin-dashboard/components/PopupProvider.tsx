'use client';

import React, { createContext, useContext } from 'react';
import CustomPopup from './CustomPopup';
import { useCustomPopup } from './useCustomPopup';

interface PopupContextType {
  showSuccess: (title: string, message: string, onConfirm?: () => void) => void;
  showError: (title: string, message: string, onConfirm?: () => void) => void;
  showWarning: (title: string, message: string, onConfirm?: () => void) => void;
  showInfo: (title: string, message: string, onConfirm?: () => void) => void;
  showConfirm: (
    title: string, 
    message: string, 
    onConfirm: () => void,
    confirmText?: string,
    cancelText?: string
  ) => void;
}

const PopupContext = createContext<PopupContextType | undefined>(undefined);

export const usePopup = () => {
  const context = useContext(PopupContext);
  if (!context) {
    throw new Error('usePopup must be used within a PopupProvider');
  }
  return context;
};

interface PopupProviderProps {
  children: React.ReactNode;
}

export const PopupProvider: React.FC<PopupProviderProps> = ({ children }) => {
  const { popup, hidePopup, showSuccess, showError, showWarning, showInfo, showConfirm } = useCustomPopup();

  const contextValue: PopupContextType = {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showConfirm
  };

  return (
    <PopupContext.Provider value={contextValue}>
      {children}
      <CustomPopup
        isOpen={popup.isOpen}
        onClose={hidePopup}
        title={popup.title}
        message={popup.message}
        type={popup.type}
        confirmText={popup.confirmText}
        cancelText={popup.cancelText}
        onConfirm={popup.onConfirm}
        showCancel={popup.showCancel}
      />
    </PopupContext.Provider>
  );
};
