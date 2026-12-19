import { z } from 'zod';
import { dateSchema, idSchema, textSchema } from './common';

/** "DEF" is the office's own acronym; kept as-is in the domain language. */
export const defRequestInputSchema = z.object({
  createdOn: dateSchema,
  receivedOn: dateSchema,
  ministry: textSchema,
  service: textSchema,
  nature: textSchema,
  transmittalSlip: textSchema,
});
export type DefRequestInput = z.infer<typeof defRequestInputSchema>;

/** Stored records may lack fields that were never captured in the old app; see correspondence. */
export const defRequestSchema = defRequestInputSchema.extend({
  id: idSchema,
  createdOn: dateSchema.nullable(),
  ministry: z.string().nullable(),
  service: z.string().nullable(),
  transmittalSlip: z.string().nullable(),
  observation: z.string().nullable(),
  userId: idSchema.nullable(),
  username: z.string().nullable(),
});
export type DefRequest = z.infer<typeof defRequestSchema>;

export const clearDefRequestSchema = z.object({ observation: textSchema });
export type ClearDefRequestInput = z.infer<typeof clearDefRequestSchema>;
