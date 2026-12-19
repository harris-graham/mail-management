import { z } from 'zod';
import { dateSchema, idSchema, textSchema, yearQuerySchema } from './common';
import { correspondenceStatusSchema } from './enums';

export const correspondenceInputSchema = z.object({
  createdOn: dateSchema,
  receivedOn: dateSchema,
  ministry: textSchema,
  service: textSchema,
  categoryId: idSchema,
  analysis: textSchema,
  transmittalSlip: textSchema,
});
export type CorrespondenceInput = z.infer<typeof correspondenceInputSchema>;

/**
 * Stored records are laxer than new input: history imported from the old app is missing
 * some fields, so those read back as null. New records must still be complete (see input schema).
 */
export const correspondenceSchema = correspondenceInputSchema.extend({
  id: idSchema,
  createdOn: dateSchema.nullable(),
  ministry: z.string().nullable(),
  service: z.string().nullable(),
  analysis: z.string().nullable(),
  transmittalSlip: z.string().nullable(),
  categoryName: z.string(),
  status: correspondenceStatusSchema,
  decisionOn: dateSchema.nullable(),
  approvedProject: z.string().nullable(),
  observation: z.string().nullable(),
  userId: idSchema.nullable(),
  username: z.string().nullable(),
});
export type Correspondence = z.infer<typeof correspondenceSchema>;

export const approveSchema = z.object({
  decisionOn: dateSchema,
  approvedProject: textSchema,
});
export type ApproveInput = z.infer<typeof approveSchema>;

export const rejectSchema = z.object({
  observation: z.string().trim().max(500).nullable().default(null),
});
export type RejectInput = z.infer<typeof rejectSchema>;

export const correspondenceListQuerySchema = yearQuerySchema.extend({
  status: z.union([correspondenceStatusSchema, z.literal('decided')]).optional(),
});
export type CorrespondenceListQuery = z.infer<typeof correspondenceListQuerySchema>;
