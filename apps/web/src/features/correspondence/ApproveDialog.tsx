import { approveSchema, type Correspondence } from '@mail/shared';
import { fr } from '@/i18n/fr';
import { todayIso } from '@/shared/lib/format';
import { EntityFormDialog } from '@/shared/ui/EntityFormDialog';
import { FormTextField } from '@/shared/ui/FormTextField';
import { correspondences } from './api';

interface Props {
  open: boolean;
  row: Correspondence | null;
  onClose: () => void;
}

type ApproveValues = { decisionOn: string; approvedProject: string };

export function ApproveDialog({ open, row, onClose }: Props) {
  const approve = correspondences.useAction<ApproveValues>('approve', fr.correspondence.approved);

  return (
    <EntityFormDialog
      mode={open ? 'create' : null}
      row={row}
      schema={approveSchema}
      titles={{ create: fr.correspondence.approveTitle, edit: fr.correspondence.approveTitle }}
      submit={{ label: fr.correspondence.approve, color: 'success' }}
      emptyValues={() => ({ decisionOn: todayIso(), approvedProject: '' })}
      toValues={() => ({ decisionOn: todayIso(), approvedProject: '' })}
      onSubmit={(values, _mode, current) => {
        if (!current) return Promise.reject(new Error('No correspondence selected'));
        return approve.mutateAsync({ id: current.id, body: values });
      }}
      onClose={onClose}
    >
      {(form) => (
        <>
          <FormTextField
            form={form}
            name="decisionOn"
            label={fr.correspondence.decisionOn}
            type="date"
          />
          <FormTextField
            form={form}
            name="approvedProject"
            label={fr.correspondence.approvedProject}
            autoFocus
          />
        </>
      )}
    </EntityFormDialog>
  );
}
