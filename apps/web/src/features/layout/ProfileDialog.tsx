import type { User } from '@mail/shared';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from '@mui/material';
import { fr } from '@/i18n/fr';

interface Props {
  open: boolean;
  user: User;
  onClose: () => void;
}

export function ProfileDialog({ open, user, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle align="center">{fr.user.title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label={fr.user.username}
            value={user.username}
            variant="standard"
            slotProps={{ input: { readOnly: true } }}
          />
          <TextField
            label={fr.user.role}
            value={fr.user.roles[user.role]}
            variant="standard"
            slotProps={{ input: { readOnly: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} variant="contained" color="inherit">
          {fr.common.close}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
