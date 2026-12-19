import { MIN_PASSWORD_LENGTH, passwordTooShortMessage, updateUserSchema } from '@mail/shared';
import { z } from 'zod';

/**
 * The edit form's version of `updateUserSchema`. The API takes the password as "present or
 * absent", but a form field is always a string: blank means "keep the current password" (the page
 * leaves it out of the request), anything else must meet the normal length rule.
 */
export const editUserFormSchema = updateUserSchema.extend({
  password: z
    .string()
    .max(200, 'Trop long')
    .refine(
      (value) => value === '' || value.length >= MIN_PASSWORD_LENGTH,
      passwordTooShortMessage,
    ),
});
