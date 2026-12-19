import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '@mail/shared';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { fr } from '@/i18n/fr';
import { FormTextField } from '@/shared/ui/FormTextField';
import { useLogin } from './auth';

type LoginValues = { employeeNumber: string; password: string };

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { employeeNumber: '', password: '' },
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await login.mutateAsync(values);
      await navigate({ to: '/' });
    } catch {
      // The failure message is already shown by the query client.
    }
  });

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'grey.100' }}>
      <Card sx={{ width: 420 }}>
        <CardContent>
          <Typography variant="h5" component="h1" align="center" sx={{ mb: 3, fontWeight: 600 }}>
            {fr.login.title}
          </Typography>
          <form onSubmit={submit} noValidate>
            <Stack spacing={2}>
              <FormTextField
                form={form}
                name="employeeNumber"
                label={fr.login.employeeNumber}
                autoFocus
              />
              <TextField
                {...form.register('password')}
                label={fr.login.password}
                type={showPassword ? 'text' : 'password'}
                variant="standard"
                fullWidth
                error={Boolean(form.formState.errors.password)}
                helperText={form.formState.errors.password?.message}
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          edge="end"
                          aria-label={showPassword ? fr.login.hidePassword : fr.login.showPassword}
                          onClick={() => setShowPassword((shown) => !shown)}
                          onMouseDown={(event) => event.preventDefault()}
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <Button type="submit" variant="contained" disabled={login.isPending}>
                {fr.login.submit}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
}
