import { MutationCache, QueryClient } from '@tanstack/react-query';
import { notify } from './notify';

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** Shown as a success message once the mutation completes. */
      successMessage?: string;
    };
  }
}

/**
 * One place for cross-cutting behaviour, so no page needs its own try/catch or refresh calls:
 * every successful change refetches what is on screen, and every failure is shown to the user.
 */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30_000, refetchOnWindowFocus: false } },
  mutationCache: new MutationCache({
    onSuccess: (_data, _variables, _context, mutation) => {
      const message = mutation.meta?.successMessage;
      if (message) notify(message);
      void queryClient.invalidateQueries();
    },
    onError: (error) => notify(error.message, 'error'),
  }),
});
