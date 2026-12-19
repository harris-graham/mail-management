import { useMutation, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { request, withQuery } from './api-client';

type Params = Record<string, string | number | undefined>;

/**
 * Typed React Query hooks for one REST collection (`GET/POST /path`, `PUT/DELETE /path/:id`,
 * `GET /path/years`, `POST /path/:id/:action`). Every entity page builds on this instead of
 * hand-writing its own fetch and refresh code.
 */
export function createResource<S extends z.ZodType>(name: string, basePath: string, itemSchema: S) {
  type Item = z.infer<S>;
  const listSchema = z.array(itemSchema);

  return {
    useList: (params?: Params) =>
      useQuery({
        queryKey: [name, 'list', params],
        queryFn: () => request(listSchema, 'GET', withQuery(basePath, params)),
      }),

    useYears: () =>
      useQuery({
        queryKey: [name, 'years'],
        queryFn: () => request(z.array(z.number().int()), 'GET', `${basePath}/years`),
      }),

    useCreate: <TInput>(successMessage: string) =>
      useMutation({
        meta: { successMessage },
        mutationFn: (input: TInput): Promise<Item> => request(itemSchema, 'POST', basePath, input),
      }),

    useUpdate: <TInput>(successMessage: string) =>
      useMutation({
        meta: { successMessage },
        mutationFn: ({ id, input }: { id: number; input: TInput }): Promise<Item> =>
          request(itemSchema, 'PUT', `${basePath}/${id}`, input),
      }),

    useRemove: (successMessage: string) =>
      useMutation({
        meta: { successMessage },
        mutationFn: (id: number) => request(z.undefined(), 'DELETE', `${basePath}/${id}`),
      }),

    /** A state change such as approve/reject/restore: `POST /path/:id/:action`. */
    useAction: <TBody = Record<string, never>>(action: string, successMessage: string) =>
      useMutation({
        meta: { successMessage },
        mutationFn: ({ id, body }: { id: number; body?: TBody }): Promise<Item> =>
          request(itemSchema, 'POST', `${basePath}/${id}/${action}`, body ?? {}),
      }),
  };
}
