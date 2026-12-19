import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';
import { fr } from '@/i18n/fr';

interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmColor?: 'primary' | 'warning' | 'success' | 'error' | 'info';
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  confirmColor = 'error',
  busy = false,
  onConfirm,
  onClose,
}: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle align="center">{title}</DialogTitle>
      <DialogContent>
        <DialogContentText align="center" color="text.primary">
          {message}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onConfirm} variant="contained" color={confirmColor} disabled={busy}>
          {confirmLabel}
        </Button>
        <Button onClick={onClose} variant="contained" color="inherit">
          {fr.common.close}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
