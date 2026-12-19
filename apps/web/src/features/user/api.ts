import { userSchema } from '@mail/shared';
import { createResource } from '@/shared/lib/resource';

export const users = createResource('users', '/api/users', userSchema);
