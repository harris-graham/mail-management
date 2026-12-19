import { useCallback, useState } from 'react';

interface DialogState<Kind extends string, Row> {
  kind: Kind;
  row: Row | null;
}

/**
 * Which dialog is open and for which row. One state value replaces the several
 * open/title/id flags each page used to juggle, and makes impossible combinations unrepresentable.
 * `open` and `close` are stable, so they can be used in memoised column definitions.
 */
export function useDialogState<Kind extends string, Row = never>() {
  const [state, setState] = useState<DialogState<Kind, Row> | null>(null);
  const open = useCallback((kind: Kind, row: Row | null = null) => setState({ kind, row }), []);
  const close = useCallback(() => setState(null), []);
  return { kind: state?.kind ?? null, row: state?.row ?? null, open, close };
}
