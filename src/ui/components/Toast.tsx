import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { href, useRoute } from '../route';

type ToastInput = { text: string; action?: { label: string; run(): void } };
type Toaster = { show(toast: ToastInput): void };

/** How long a toast stays up. Pointer or keyboard focus on it pauses the countdown. */
const VISIBLE_MS = 5000;

const ToastContext = createContext<Toaster | null>(null);

/**
 * The app's one toast, above the tab bar. Showing a toast replaces the current one, and changing
 * route closes it, so an action never applies to a screen the user has left.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const where = href(useRoute());
  const [toast, setToast] = useState<(ToastInput & { id: number }) | null>(null);
  const [shownAt, setShownAt] = useState(where);
  const [paused, setPaused] = useState(false);

  if (shownAt !== where) {
    setShownAt(where);
    setToast(null);
  }

  const toaster = useMemo<Toaster>(() => ({ show: (next) => setToast((prev) => ({ ...next, id: (prev?.id ?? 0) + 1 })) }), []);

  const id = toast?.id;
  useEffect(() => {
    if (id === undefined || paused) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, paused]);

  const close = () => {
    setToast(null);
    setPaused(false);
  };

  return (
    <ToastContext value={toaster}>
      {children}
      {toast && (
        <div
          className="toast"
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {/* A new node per toast, so a repeat of the same text is announced again. */}
          <p role="status" key={toast.id}>
            {toast.text}
          </p>
          {toast.action && (
            <button
              type="button"
              className="toast-action"
              onClick={() => {
                close();
                toast.action!.run();
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </ToastContext>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- the provider and its hook are one interface.
export function useToast(): Toaster {
  const toaster = useContext(ToastContext);
  if (!toaster) throw new Error('ToastProvider is missing');
  return toaster;
}
