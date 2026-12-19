import { Box } from '@mui/material';
import { DataGrid, type GridColDef, GridToolbar, type GridValidRowModel } from '@mui/x-data-grid';
import { frFR } from '@mui/x-data-grid/locales';
import { fr } from '@/i18n/fr';
import { formatNow } from '@/shared/lib/format';

interface Props<R extends GridValidRowModel> {
  rows: R[];
  columns: GridColDef<R>[];
  loading?: boolean;
  /** Base name of the exported CSV; the export date is appended. */
  exportName: string;
}

/** The data table every list page uses: French texts, pagination, CSV export and printing. */
export function CrudDataGrid<R extends GridValidRowModel>({
  rows,
  columns,
  loading,
  exportName,
}: Props<R>) {
  return (
    <Box sx={{ height: 550, width: '100%' }}>
      <DataGrid
        rows={rows}
        columns={columns}
        loading={loading}
        localeText={frFR.components.MuiDataGrid.defaultProps.localeText}
        initialState={{ pagination: { paginationModel: { page: 0, pageSize: 10 } } }}
        pageSizeOptions={[10, 50, 100]}
        showToolbar
        slots={{ toolbar: GridToolbar }}
        slotProps={{
          toolbar: {
            csvOptions: {
              fileName: fr.grid.exportName(exportName, formatNow()),
              utf8WithBom: true,
            },
            printOptions: { hideToolbar: true },
          },
        }}
      />
    </Box>
  );
}
