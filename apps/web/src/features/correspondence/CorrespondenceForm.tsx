import { type Correspondence, correspondenceInputSchema } from '@mail/shared';
import { fr } from '@/i18n/fr';
import { todayIso } from '@/shared/lib/format';
import { EntityFormDialog, type FormMode } from '@/shared/ui/EntityFormDialog';
import { FormTextField } from '@/shared/ui/FormTextField';
import { correspondences } from './api';
import { CategoryField } from './CategoryField';

interface Props {
  mode: FormMode | null;
  row: Correspondence | null;
  onClose: () => void;
}

const emptyValues = () => ({
  createdOn: '',
  receivedOn: todayIso(),
  ministry: '',
  service: '',
  categoryId: 0,
  analysis: '',
  transmittalSlip: '',
});

/** Stored rows may lack fields imported from the old app; they show as blanks to be completed. */
const toValues = (row: Correspondence) => ({
  createdOn: row.createdOn ?? '',
  receivedOn: row.receivedOn,
  ministry: row.ministry ?? '',
  service: row.service ?? '',
  categoryId: row.categoryId,
  analysis: row.analysis ?? '',
  transmittalSlip: row.transmittalSlip ?? '',
});

export function CorrespondenceForm({ mode, row, onClose }: Props) {
  const create = correspondences.useCreate<ReturnType<typeof emptyValues>>(fr.correspondence.added);
  const update = correspondences.useUpdate<ReturnType<typeof emptyValues>>(
    fr.correspondence.updated,
  );

  return (
    <EntityFormDialog
      mode={mode}
      row={row}
      schema={correspondenceInputSchema}
      titles={{ create: fr.correspondence.addTitle, edit: fr.correspondence.editTitle }}
      emptyValues={emptyValues}
      toValues={toValues}
      onSubmit={(values, formMode, current) =>
        formMode === 'edit' && current
          ? update.mutateAsync({ id: current.id, input: values })
          : create.mutateAsync(values)
      }
      onClose={onClose}
    >
      {(form) => (
        <>
          <FormTextField
            form={form}
            name="createdOn"
            label={fr.correspondence.createdOn}
            type="date"
          />
          <FormTextField
            form={form}
            name="receivedOn"
            label={fr.correspondence.receivedOn}
            type="date"
          />
          <FormTextField form={form} name="ministry" label={fr.correspondence.ministry} />
          <FormTextField form={form} name="service" label={fr.correspondence.service} />
          <CategoryField
            value={form.watch('categoryId')}
            onChange={(id) =>
              form.setValue('categoryId', id, { shouldValidate: form.formState.isSubmitted })
            }
            error={form.formState.errors.categoryId?.message}
          />
          <FormTextField form={form} name="analysis" label={fr.correspondence.analysis} />
          <FormTextField
            form={form}
            name="transmittalSlip"
            label={fr.correspondence.transmittalSlip}
          />
        </>
      )}
    </EntityFormDialog>
  );
}
