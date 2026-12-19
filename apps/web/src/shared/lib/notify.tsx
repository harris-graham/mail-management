import { Alert, Snackbar } from '@mui/material';
import { useSyncExternalStore } from 'react';

type Severity = 'success' | 'error' | 'warning' | 'info';
interface Notice {
  id: number;
  message: string;
  severity: Severity;
}

/** A tiny store, so non-React code (the query client) can show a message too. */
let current: Notice | null = null;
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => {
  for (const listener of listeners) listener();
};

export function notify(message: string, severity: Severity = 'success'): void {
  current = { id: nextId++, message, severity };
  emit();
}

const dismiss = () => {
  current = null;
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Mount once near the root; it renders whichever message was last sent to `notify`. */
export function NotifyHost() {
  const notice = useSyncExternalStore(subscribe, () => current);
  return (
    <Snackbar
      key={notice?.id}
      open={notice !== null}
      autoHideDuration={6000}
      onClose={(_event, reason) => {
        if (reason !== 'clickaway') dismiss();
      }}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert
        elevation={6}
        variant="filled"
        severity={notice?.severity ?? 'info'}
        onClose={dismiss}
        sx={{ width: '100%' }}
      >
        {notice?.message}
      </Alert>
    </Snackbar>
  );
}
