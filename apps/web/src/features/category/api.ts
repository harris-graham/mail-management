import { categorySchema } from '@mail/shared';
import { createResource } from '@/shared/lib/resource';

export const categories = createResource('categories', '/api/categories', categorySchema);
