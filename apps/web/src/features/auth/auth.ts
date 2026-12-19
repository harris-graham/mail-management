import { type LoginInput, userSchema } from '@mail/shared';
import { queryOptions, useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request } from '@/shared/lib/api-client';

export const meQuery = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: () => request(userSchema, 'GET', '/api/auth/me'),
});

export const useCurrentUser = () => useQuery(meQuery).data;

export const useLogin = () =>
  useMutation({
    mutationFn: (input: LoginInput) => request(userSchema, 'POST', '/api/auth/login', input),
  });

export const useLogout = () =>
  useMutation({
    mutationFn: () => request(z.object({ ok: z.literal(true) }), 'POST', '/api/auth/logout'),
  });
