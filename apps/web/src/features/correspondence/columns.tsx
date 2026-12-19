import type { Correspondence } from '@mail/shared';
import type { GridColDef } from '@mui/x-data-grid';
import { fr } from '@/i18n/fr';
import { dateColumn, textColumn } from '@/shared/ui/columns';

type Column = GridColDef<Correspondence>;

/** The correspondence columns, defined once; each page picks the ones it shows. */
export const correspondenceColumns = {
  id: textColumn<Correspondence>('id', fr.common.orderNumber, { maxWidth: 110 }),
  createdOn: dateColumn<Correspondence>('createdOn', fr.correspondence.createdOn),
  receivedOn: dateColumn<Correspondence>('receivedOn', fr.correspondence.receivedOn),
  decisionOn: dateColumn<Correspondence>('decisionOn', fr.correspondence.decisionOn),
  ministry: textColumn<Correspondence>('ministry', fr.correspondence.ministry),
  service: textColumn<Correspondence>('service', fr.correspondence.service),
  category: textColumn<Correspondence>('categoryName', fr.correspondence.category),
  analysis: textColumn<Correspondence>('analysis', fr.correspondence.analysis),
  transmittalSlip: textColumn<Correspondence>('transmittalSlip', fr.correspondence.transmittalSlip),
  status: textColumn<Correspondence>('status', fr.correspondence.status, {
    valueFormatter: (value: Correspondence['status']) => fr.status[value],
  }),
  observation: textColumn<Correspondence>('observation', fr.correspondence.observation),
  approvedProject: textColumn<Correspondence>('approvedProject', fr.correspondence.approvedProject),
  user: textColumn<Correspondence>('username', fr.common.user),
} satisfies Record<string, Column>;
