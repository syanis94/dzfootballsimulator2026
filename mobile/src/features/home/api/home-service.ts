import { z } from 'zod';

import { appConfig } from '@/core/config/env';

export const homeSummarySchema = z.object({
  appName: z.string(),
  description: z.string(),
  modules: z.array(
    z.object({
      name: z.string(),
      detail: z.string(),
    }),
  ),
});

export type HomeSummary = z.infer<typeof homeSummarySchema>;

export async function getHomeSummary(): Promise<HomeSummary> {
  return homeSummarySchema.parse({
    appName: appConfig.name,
    description: 'Base Expo modulaire prete pour Android, iOS et web.',
    modules: [
      { name: 'core', detail: 'configuration, providers, theme, stockage et reseau' },
      { name: 'features', detail: 'domaines metier isoles par ecran et logique' },
      { name: 'shared', detail: 'composants reutilisables et styles communs' },
    ],
  });
}
