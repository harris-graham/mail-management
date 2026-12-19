import type { GridActionsColDef, GridColDef, GridValidRowModel } from '@mui/x-data-grid';
import { fr } from '@/i18n/fr';
import { formatDate } from '@/shared/lib/format';

/** A date column rendered as "12 mars 2026". Replaces the formatter that used to be pasted per column. */
export function dateColumn<R extends GridValidRowModel>(
  field: keyof R & string,
  headerName: string,
): GridColDef<R> {
  return {
    field,
    headerName,
    flex: 1,
    minWidth: 150,
    valueFormatter: (value: string | null) => formatDate(value),
  };
}

export function textColumn<R extends GridValidRowModel>(
  field: keyof R & string,
  headerName: string,
  options: Partial<GridColDef<R>> = {},
): GridColDef<R> {
  return { field, headerName, flex: 1, minWidth: 120, ...options };
}

/**
 * Row actions (edit, delete, ...). Put this FIRST in the column list: the grid only renders the
 * columns that fit the screen, so an actions column at the far right would be out of reach on
 * tables with many columns.
 */
export function actionsColumn<R extends GridValidRowModel>(
  getActions: GridActionsColDef<R>['getActions'],
  width = 130,
): GridActionsColDef<R> {
  return {
    field: 'actions',
    type: 'actions',
    headerName: fr.common.actions,
    width,
    resizable: false,
    getActions,
  };
}
