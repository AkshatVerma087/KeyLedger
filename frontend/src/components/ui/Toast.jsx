import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cx } from "../../lib/cx.js";

const VISIBLE_MS = 3200;

const ToastContext = createContext(null);

// const showToast = useToast();  showToast("Key revoked");
export const useToast = () => useContext(ToastContext).showToast;

/*
  Shows one short message at the bottom of the page. An open dialog covers the
  page, so the message then appears inside the dialog, in its DialogToasts.
*/
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const [dialogPlaces, setDialogPlaces] = useState([]);

  const showToast = useCallback((message) => {
    // A new object each time, so the same message can be shown twice.
    setToast({ message, id: Date.now() });
  }, []);

  // Used as a ref: called with the element, and the result when it goes away.
  const addDialogPlace = useCallback((element) => {
    setDialogPlaces((places) => [...places, element]);
    return () =>
      setDialogPlaces((places) => places.filter((place) => place !== element));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(
    () => ({ showToast, addDialogPlace }),
    [showToast, addDialogPlace],
  );

  const inDialog = dialogPlaces.at(-1);
  const message = toast && (
    <p
      key={toast.id}
      className={cx(
        "bg-text px-5.5 py-3.5 font-medium text-bg",
        inDialog
          ? "mt-4 animate-fade-in text-center"
          : "max-w-full animate-toast shadow-menu",
      )}
    >
      {toast.message}
    </p>
  );

  return (
    <ToastContext value={value}>
      {children}
      {/* Always on the page: screen readers only announce changes inside an
          area that was already there. */}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center"
      >
        {!inDialog && message}
      </div>
      {inDialog && createPortal(message, inDialog)}
    </ToastContext>
  );
}

// The place for messages inside a dialog. Dialog.jsx has one already.
export function DialogToasts() {
  const { addDialogPlace } = useContext(ToastContext);
  return <div ref={addDialogPlace} role="status" />;
}
