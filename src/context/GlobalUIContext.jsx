
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  XCircle,
  X,
  LoaderCircle,
} from 'lucide-react';

import './GlobalUI.css';

const GlobalUIContext = createContext(null);

const defaultConfirmOptions = {
  title: 'Are you sure?',
  message: 'Please confirm that you want to continue.',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  variant: 'warning',
};

export function GlobalUIProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const resolverRef = useRef(null);
  const toastTimerRef = useRef(null);
  const cancelButtonRef = useRef(null);

  const closeDialog = useCallback((result = false) => {
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }

    setDialog(null);
  }, []);

  const confirm = useCallback((options = {}) => {
    const settings = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      if (resolverRef.current) {
        resolverRef.current(false);
      }

      resolverRef.current = resolve;

      setDialog({
        ...defaultConfirmOptions,
        ...settings,
        mode: 'confirm',
      });
    });
  }, []);

  const alert = useCallback((options = {}) => {
    const settings = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      if (resolverRef.current) {
        resolverRef.current(false);
      }

      resolverRef.current = resolve;

      setDialog({
        title: settings.title || 'Notification',
        message: settings.message || '',
        confirmText: settings.confirmText || 'Okay',
        variant: settings.variant || 'info',
        mode: 'alert',
      });
    });
  }, []);

  const notify = useCallback((message, variant = 'success', duration = 3500) => {
    clearTimeout(toastTimerRef.current);

    setToast({
      id: Date.now(),
      message,
      variant,
    });

    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, duration);
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDialog(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    const focusTimer = setTimeout(() => {
      cancelButtonRef.current?.focus();
    }, 0);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(focusTimer);
    };
  }, [dialog, closeDialog]);

  useEffect(() => {
    return () => {
      clearTimeout(toastTimerRef.current);

      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, []);

  const Icon = dialog
    ? {
        danger: XCircle,
        warning: AlertTriangle,
        success: CheckCircle2,
        info: Info,
      }[dialog.variant] || Info
    : Info;

  const ToastIcon = toast
    ? {
        success: CheckCircle2,
        error: XCircle,
        warning: AlertTriangle,
        info: Info,
      }[toast.variant] || Info
    : Info;

  return (
    <GlobalUIContext.Provider value={{ confirm, alert, notify }}>
      {children}

      {typeof document !== 'undefined' && createPortal(
        <>
          {dialog && (
            <div
              className="ag-global-overlay"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  closeDialog(false);
                }
              }}
            >
              <section
                className={`ag-global-dialog ag-global-dialog--${dialog.variant}`}
                role={dialog.mode === 'confirm' ? 'alertdialog' : 'dialog'}
                aria-modal="true"
                aria-labelledby="ag-global-dialog-title"
                aria-describedby="ag-global-dialog-message"
              >
                <button
                  type="button"
                  className="ag-global-dialog-close"
                  onClick={() => closeDialog(false)}
                  aria-label="Close dialog"
                >
                  <X size={19} />
                </button>

                <div className="ag-global-dialog-icon">
                  <Icon size={27} strokeWidth={2} />
                </div>

                <div className="ag-global-dialog-content">
                  <h2 id="ag-global-dialog-title">{dialog.title}</h2>

                  <p id="ag-global-dialog-message">
                    {dialog.message}
                  </p>
                </div>

                <div className="ag-global-dialog-actions">
                  {dialog.mode === 'confirm' && (
                    <button
                      ref={cancelButtonRef}
                      type="button"
                      className="ag-global-button ag-global-button--secondary"
                      onClick={() => closeDialog(false)}
                    >
                      {dialog.cancelText}
                    </button>
                  )}

                  <button
                    type="button"
                    className={`ag-global-button ${
                      dialog.variant === 'danger'
                        ? 'ag-global-button--danger'
                        : 'ag-global-button--primary'
                    }`}
                    onClick={() => closeDialog(true)}
                  >
                    {dialog.confirmText}
                  </button>
                </div>
              </section>
            </div>
          )}

          {toast && (
            <div
              className={`ag-global-toast ag-global-toast--${toast.variant}`}
              role={toast.variant === 'error' ? 'alert' : 'status'}
            >
              <ToastIcon size={20} />

              <span>{toast.message}</span>

              <button
                type="button"
                onClick={() => {
                  clearTimeout(toastTimerRef.current);
                  setToast(null);
                }}
                aria-label="Dismiss notification"
              >
                <X size={17} />
              </button>
            </div>
          )}
        </>,
        document.body
      )}
    </GlobalUIContext.Provider>
  );
}

export function useGlobalUI() {
  const context = useContext(GlobalUIContext);

  if (!context) {
    throw new Error(
      'useGlobalUI must be used inside GlobalUIProvider.'
    );
  }

  return context;
}
