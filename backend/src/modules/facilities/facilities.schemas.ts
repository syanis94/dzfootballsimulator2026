import { z } from 'zod';

import { BOOST_TYPES, FACILITY_TYPES } from './facilities-engine.js';

export const upgradeFacilitySchema = z.object({
  type: z.enum(FACILITY_TYPES),
});

export const claimGeneratedBoostSchema = z.object({
  type: z.enum(BOOST_TYPES),
});
