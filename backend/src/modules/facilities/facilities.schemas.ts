import { z } from 'zod';

import { FACILITY_TYPES } from './facilities-engine.js';

export const upgradeFacilitySchema = z.object({
  type: z.enum(FACILITY_TYPES),
});
