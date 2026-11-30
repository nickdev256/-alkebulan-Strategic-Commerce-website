
import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-react';

import './GlobalToast.css';

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

export default function GlobalToast({
  toast,
  onClose,
}) {
  if (!toast) return null;

  const Icon = icons[toast.variant] || Info;

  return (
    <div
      className={`ag-toast ag-toast--${toast.variant}`}
      role={toast.variant === 'error' ? 'alert' : 'status'}
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
    >
      <Icon className="ag-toast-icon" size={21} />

      <span className="ag-toast-message">
        {toast.message}
      </span>

      <button
        type="button"
        className="ag-toast-close"
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        <X size={17} />
      </button>
    </div>
  );
}
