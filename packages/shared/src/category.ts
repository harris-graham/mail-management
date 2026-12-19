import { z } from 'zod';
import { idSchema } from './common';

/** A "nature" in the legacy app: the kind of a correspondence. */
export const categorySchema = z.object({ id: idSchema, name: z.string() });
export type Category = z.infer<typeof categorySchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Champ requis').max(200, 'Trop long'),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;
