import { correspondenceSchema } from '@mail/shared';
import { createResource } from '@/shared/lib/resource';

export const correspondences = createResource(
  'correspondences',
  '/api/correspondences',
  correspondenceSchema,
);
