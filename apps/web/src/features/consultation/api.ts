import { consultationSchema } from '@mail/shared';
import { createResource } from '@/shared/lib/resource';

export const consultations = createResource(
  'consultations',
  '/api/consultations',
  consultationSchema,
);
