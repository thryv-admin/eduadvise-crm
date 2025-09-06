'use client';

import { useState, useCallback } from 'react';

interface PopupState {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  showCancel?: boolean;
}

export const useCustomPopup = () => {
  const [popup, setPopup] = useState<PopupState>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info'
  });

  const showPopup = useCallback(({
    title,
    message,
    type = 'info',
    confirmText = 'OK',
    cancelText = 'Cancel',
    onConfirm,
    showCancel = false
  }: Omit<PopupState, 'isOpen'>) => {
    setPopup({
      isOpen: true,
      title,
      message,
      type,
      confirmText,
      cancelText,
      onConfirm,
      showCancel
    });
  }, []);

  const hidePopup = useCallback(() => {
    setPopup(prev => ({ ...prev, isOpen: false }));
  }, []);

  // Convenience methods for different types
  const showSuccess = useCallback((title: string, message: string, onConfirm?: () => void) => {
    showPopup({ title, message, type: 'success', onConfirm });
  }, [showPopup]);

  const showError = useCallback((title: string, message: string, onConfirm?: () => void) => {
    showPopup({ title, message, type: 'error', onConfirm });
  }, [showPopup]);

  const showWarning = useCallback((title: string, message: string, onConfirm?: () => void) => {
    showPopup({ title, message, type: 'warning', onConfirm });
  }, [showPopup]);

  const showInfo = useCallback((title: string, message: string, onConfirm?: () => void) => {
    showPopup({ title, message, type: 'info', onConfirm });
  }, [showPopup]);

  const showConfirm = useCallback((
    title: string, 
    message: string, 
    onConfirm: () => void,
    confirmText = 'Confirm',
    cancelText = 'Cancel'
  ) => {
    showPopup({ 
      title, 
      message, 
      type: 'warning', 
      onConfirm, 
      showCancel: true,
      confirmText,
      cancelText
    });
  }, [showPopup]);

  return {
    popup,
    showPopup,
    hidePopup,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showConfirm
  };
};
