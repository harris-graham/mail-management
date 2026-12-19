import { z } from 'zod';

export const roleSchema = z.enum(['admin', 'normal']);
export type Role = z.infer<typeof roleSchema>;

/**
 * Lifecycle of a correspondence.
 * `pending` -> `approved` | `rejected` (decision), and a decided item can be restored to `pending`.
 * The archive is simply the set of decided items, not a separate table.
 */
export const correspondenceStatusSchema = z.enum(['pending', 'approved', 'rejected']);
export type CorrespondenceStatus = z.infer<typeof correspondenceStatusSchema>;
