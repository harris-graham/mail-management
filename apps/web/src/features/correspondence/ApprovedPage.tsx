import { useState } from 'react';
import { fr } from '@/i18n/fr';
import { CrudDataGrid } from '@/shared/ui/CrudDataGrid';
import { PageHeader } from '@/shared/ui/PageHeader';
import { currentYear, YearSelect } from '@/shared/ui/YearSelect';
import { correspondences } from './api';
import { correspondenceColumns as c } from './columns';

const columns = [
  c.id,
  c.createdOn,
  c.receivedOn,
  c.decisionOn,
  c.ministry,
  c.service,
  c.analysis,
  c.transmittalSlip,
  c.approvedProject,
  c.user,
];

/** Read-only list of the correspondences that were approved ("visées"). */
export function ApprovedPage() {
  const [year, setYear] = useState(currentYear());
  const years = correspondences.useYears().data ?? [];
  const list = correspondences.useList({ year, status: 'approved' });

  return (
    <>
      <PageHeader
        title={fr.approvedPage.title}
        right={<YearSelect value={year} years={years} onChange={setYear} />}
      />
      <CrudDataGrid
        rows={list.data ?? []}
        columns={columns}
        loading={list.isLoading}
        exportName={fr.approvedPage.title}
      />
    </>
  );
}
