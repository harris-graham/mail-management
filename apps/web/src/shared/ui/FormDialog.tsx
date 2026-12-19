import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack } from '@mui/material';
import type { FormEvent, ReactNode } from 'react';
import { fr } from '@/i18n/fr';

interface Props {
  open: boolean;
  title: string;
  submitLabel: string;
  submitColor?: 'primary' | 'warning' | 'success' | 'error' | 'info';
  submitting?: boolean;
  onClose: () => void;
  /** Receives the browser event already prevented; usually `form.handleSubmit(...)`. */
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

export function FormDialog({
  open,
  title,
  submitLabel,
  submitColor = 'primary',
  submitting = false,
  onClose,
  onSubmit,
  children,
}: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form
        noValidate
        onSubmit={(event) => {
          // React events bubble through portals: without this, submitting a dialog opened from
          // inside another form dialog would also submit the parent form.
          event.stopPropagation();
          onSubmit(event);
        }}
      >
        <DialogTitle align="center">{title}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {children}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button type="submit" variant="contained" color={submitColor} disabled={submitting}>
            {submitLabel}
          </Button>
          <Button onClick={onClose} variant="contained" color="inherit">
            {fr.common.close}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
