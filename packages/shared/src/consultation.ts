import { z } from 'zod';
import { dateSchema, idSchema, textSchema } from './common';

export const consultationInputSchema = z.object({
  arrivedOn: dateSchema,
  description: textSchema,
  origin: textSchema,
  postedOn: dateSchema,
  bidDeadline: dateSchema,
});
export type ConsultationInput = z.infer<typeof consultationInputSchema>;

export const consultationSchema = consultationInputSchema.extend({
  id: idSchema,
  userId: idSchema.nullable(),
  username: z.string().nullable(),
});
export type Consultation = z.infer<typeof consultationSchema>;
