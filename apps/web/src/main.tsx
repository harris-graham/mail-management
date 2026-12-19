import { CssBaseline, createTheme, ThemeProvider } from '@mui/material';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { z } from 'zod';
import { createAppRouter } from './router';
import { setUnauthorizedHandler } from './shared/lib/api-client';
import { NotifyHost } from './shared/lib/notify';
import { queryClient } from './shared/lib/query-client';

z.config(z.locales.fr());

const theme = createTheme({ palette: { primary: { main: '#1976d2' } } });
const router = createAppRouter(queryClient);

// When the server reports the session is gone, drop cached data and return to the login page.
setUnauthorizedHandler(() => {
  queryClient.clear();
  void router.navigate({ to: '/login' });
});

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <NotifyHost />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
