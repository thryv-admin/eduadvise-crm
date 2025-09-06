'use client';

import React from 'react';
import '../styles/CustomPopup.css';

interface CustomPopupProps {
  isVisible: boolean;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const CustomPopup: React.FC<CustomPopupProps> = ({
  isVisible,
  type,
  title,
  message,
  onConfirm,
  onCancel,
}) => {
  if (!isVisible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return '✓';
      case 'error':
        return '✕';
      case 'warning':
        return '⚠';
      case 'info':
        return 'ℹ';
      default:
        return 'ℹ';
    }
  };

  const getTypeClass = () => {
    return `popup-${type}`;
  };

  return (
    <div className="popup-overlay" onClick={onCancel}>
      <div className={`popup-container ${getTypeClass()}`} onClick={(e) => e.stopPropagation()}>
        <div className="popup-header">
          <div className="popup-icon">
            {getIcon()}
          </div>
          <h3 className="popup-title">{title}</h3>
        </div>
        <div className="popup-content">
          <p className="popup-message">{message}</p>
        </div>
        <div className="popup-actions">
          {type === 'warning' ? (
            <>
              <button className="popup-btn popup-btn-secondary" onClick={onCancel}>
                Cancel
              </button>
              <button className="popup-btn popup-btn-primary" onClick={onConfirm}>
                Confirm
              </button>
            </>
          ) : (
            <button className="popup-btn popup-btn-primary" onClick={onConfirm}>
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomPopup;
