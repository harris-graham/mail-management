import { defRequestSchema } from '@mail/shared';
import { createResource } from '@/shared/lib/resource';

export const defRequests = createResource('def-requests', '/api/def-requests', defRequestSchema);
