import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { resolveApiBaseUrl } from '@/core/config/api-base-url';

type ExtraConfig = {
  apiBaseUrl?: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as ExtraConfig;
const hostUri =
  (Constants.expoConfig as { hostUri?: string } | null)?.hostUri ??
  (Constants as unknown as { expoGoConfig?: { debuggerHost?: string } }).expoGoConfig
    ?.debuggerHost;
const configuredApiBaseUrl = extra.apiBaseUrl ?? 'http://localhost:4000/api';

export const appConfig = {
  name: Constants.expoConfig?.name ?? 'mobile',
  slug: Constants.expoConfig?.slug ?? 'mobile',
  version: Constants.expoConfig?.version ?? '1.0.0',
  apiBaseUrl: resolveApiBaseUrl({
    configuredUrl: configuredApiBaseUrl,
    hostUri,
    platform: Platform.OS,
  }),
} as const;
