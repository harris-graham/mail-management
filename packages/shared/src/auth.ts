import { z } from 'zod';

export const loginSchema = z.object({
  employeeNumber: z.string().trim().min(1, 'Champ requis'),
  password: z.string().min(1, 'Champ requis'),
});
export type LoginInput = z.infer<typeof loginSchema>;
