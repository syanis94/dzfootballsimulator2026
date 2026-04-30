import type { PlatformOSType } from 'react-native';

type ResolveApiBaseUrlInput = {
  configuredUrl: string;
  hostUri?: string;
  platform: PlatformOSType;
};

export function resolveApiBaseUrl({ configuredUrl, hostUri, platform }: ResolveApiBaseUrlInput) {
  if (platform === 'web' || !configuredUrl.includes('localhost')) {
    return configuredUrl;
  }

  const host = hostUri?.split(':')[0];
  if (host) {
    return configuredUrl.replace('localhost', host);
  }

  if (platform === 'android') {
    return configuredUrl.replace('localhost', '192.168.1.68');
  }

  return configuredUrl;
}
