import { z } from 'zod';

/** Calendar date as `YYYY-MM-DD` (no time zone). */
export const dateSchema = z.iso.date('Date requise');

export const idSchema = z.number().int().positive('Champ requis');

export const idParamSchema = z.object({ id: z.coerce.number().int().positive() });

const requiredText = z.string().trim().min(1, 'Champ requis').max(500, 'Trop long');
export const textSchema = requiredText;
export const optionalTextSchema = z.string().trim().max(500).nullable().default(null);

/** `?year=2026` filter shared by every list endpoint. Omitted means "all years". */
export const yearQuerySchema = z.object({
  year: z.coerce.number().int().min(1900).max(2200).optional(),
});
export type YearQuery = z.infer<typeof yearQuerySchema>;

export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const messageSchema = z.object({ message: z.string() });
export type MessageResponse = z.infer<typeof messageSchema>;
