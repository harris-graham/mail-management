import { z } from 'zod';
import { idSchema } from './common';
import { roleSchema } from './enums';

/** Public view of a user. The password hash never leaves the API. */
export const userSchema = z.object({
  id: idSchema,
  employeeNumber: z.string(),
  username: z.string(),
  role: roleSchema,
});
export type User = z.infer<typeof userSchema>;

const employeeNumber = z.string().trim().min(1, 'Champ requis').max(20, 'Trop long');
const username = z.string().trim().min(1, 'Champ requis').max(100, 'Trop long');
export const MIN_PASSWORD_LENGTH = 8;
export const passwordTooShortMessage = `Au moins ${MIN_PASSWORD_LENGTH} caractères`;
const password = z.string().min(MIN_PASSWORD_LENGTH, passwordTooShortMessage).max(200, 'Trop long');

export const createUserSchema = z.object({
  employeeNumber,
  username,
  password,
  role: roleSchema.default('normal'),
});
export type CreateUserInput = z.infer<typeof createUserSchema>;

/** Password is optional on update: omitted means "keep the current one". */
export const updateUserSchema = z.object({
  employeeNumber,
  username,
  password: password.optional(),
  role: roleSchema,
});
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
