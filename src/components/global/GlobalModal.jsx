
import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  X,
} from 'lucide-react';

import './GlobalModal.css';

const icons = {
  danger: XCircle,
  warning: AlertTriangle,
  success: CheckCircle2,
  info: Info,
};

export default function GlobalModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'warning',
  mode = 'confirm',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCancel?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const Icon = icons[variant] || Info;

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget) {
      onCancel?.();
    }
  };

  return (
    <div
      className="ag-modal-overlay"
      onMouseDown={handleBackdropClick}
    >
      <section
        className={`ag-modal ag-modal--${variant}`}
        role={mode === 'confirm' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="ag-modal-title"
        aria-describedby="ag-modal-message"
      >
        <button
          type="button"
          className="ag-modal-close"
          onClick={onCancel}
          aria-label="Close dialog"
        >
          <X size={19} />
        </button>

        <div className="ag-modal-icon">
          <Icon size={28} strokeWidth={2} />
        </div>

        <div className="ag-modal-content">
          <h2 id="ag-modal-title">{title}</h2>

          <p id="ag-modal-message">{message}</p>
        </div>

        <div className="ag-modal-actions">
          {mode === 'confirm' && (
            <button
              type="button"
              className="ag-modal-button ag-modal-button--cancel"
              onClick={onCancel}
            >
              {cancelText}
            </button>
          )}

          <button
            type="button"
            className={`ag-modal-button ${
              variant === 'danger'
                ? 'ag-modal-button--danger'
                : 'ag-modal-button--confirm'
            }`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
