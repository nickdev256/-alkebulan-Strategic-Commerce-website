
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import GlobalModal from '../components/global/GlobalModal.jsx';
import GlobalToast from '../components/global/GlobalToast.jsx';

const ModalContext = createContext(null);

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);

  const modalResolver = useRef(null);
  const toastTimer = useRef(null);

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const closeModal = useCallback((result = false) => {
    if (modalResolver.current) {
      modalResolver.current(result);
      modalResolver.current = null;
    }

    setModal(null);
  }, []);

  // ==========================================
  // CONFIRMATION DIALOG
  // ==========================================

  const confirm = useCallback((options = {}) => {
    const settings = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      if (modalResolver.current) {
        modalResolver.current(false);
      }

      modalResolver.current = resolve;

      setModal({
        title: settings.title || 'Are you sure?',
        message: settings.message || 'Please confirm that you want to continue.',
        confirmText: settings.confirmText || 'Confirm',
        cancelText: settings.cancelText || 'Cancel',
        variant: settings.variant || 'warning',
        mode: 'confirm',
      });
    });
  }, []);

  // ==========================================
  // INFORMATION / ALERT DIALOG
  // ==========================================

  const alert = useCallback((options = {}) => {
    const settings = typeof options === 'string'
      ? { message: options }
      : options;

    return new Promise((resolve) => {
      if (modalResolver.current) {
        modalResolver.current(false);
      }

      modalResolver.current = resolve;

      setModal({
        title: settings.title || 'Notification',
        message: settings.message || '',
        confirmText: settings.confirmText || 'Okay',
        cancelText: '',
        variant: settings.variant || 'info',
        mode: 'alert',
      });
    });
  }, []);

  // ==========================================
  // TOAST NOTIFICATIONS
  // ==========================================

  const notify = useCallback((
    message,
    variant = 'success',
    duration = 3500
  ) => {
    clearTimeout(toastTimer.current);

    setToast({
      id: Date.now(),
      message,
      variant,
    });

    if (duration > 0) {
      toastTimer.current = setTimeout(() => {
        setToast(null);
      }, duration);
    }
  }, []);

  const closeToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  // ==========================================
  // BODY SCROLL LOCK
  // ==========================================

  useEffect(() => {
    if (!modal) return undefined;

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [modal]);

  // ==========================================
  // CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      clearTimeout(toastTimer.current);

      if (modalResolver.current) {
        modalResolver.current(false);
        modalResolver.current = null;
      }
    };
  }, []);

  // ==========================================
  // CONTEXT PROVIDER
  // ==========================================

  const contextValue = {
    confirm,
    alert,
    notify,
    closeModal,
  };

  return (
    <ModalContext.Provider value={contextValue}>
      {children}

      <GlobalModal
        isOpen={Boolean(modal)}
        title={modal?.title}
        message={modal?.message}
        confirmText={modal?.confirmText}
        cancelText={modal?.cancelText}
        variant={modal?.variant}
        mode={modal?.mode}
        onConfirm={() => closeModal(true)}
        onCancel={() => closeModal(false)}
      />

      <GlobalToast
        toast={toast}
        onClose={closeToast}
      />
    </ModalContext.Provider>
  );
}

// ==========================================
// GLOBAL MODAL HOOK
// ==========================================

export function useModal() {
  const context = useContext(ModalContext);

  if (!context) {
    throw new Error(
      'useModal must be used inside ModalProvider.'
    );
  }

  return context;
}

export default ModalContext;
