import type { PlatformOSType } from 'react-native';

type ResolveApiBaseUrlInput = {
  configuredUrl: string;
  hostUri?: string;
  platform: PlatformOSType;
};

export function resolveApiBaseUrl({ configuredUrl, hostUri, platform }: ResolveApiBaseUrlInput) {
  if (platform === 'web' || !isLocalhostUrl(configuredUrl)) {
    return configuredUrl;
  }

  const host = extractHost(hostUri);
  if (host) {
    return replaceLocalhost(configuredUrl, host);
  }

  if (platform === 'android') {
    return replaceLocalhost(configuredUrl, '192.168.100.52');
  }

  return configuredUrl;
}

function isLocalhostUrl(url: string) {
  return /\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/.test(url);
}

function replaceLocalhost(url: string, host: string) {
  return url.replace(/\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/, `//${host}`);
}

function extractHost(hostUri?: string) {
  if (!hostUri) {
    return undefined;
  }

  try {
    const url = new URL(hostUri.includes('://') ? hostUri : `http://${hostUri}`);
    return url.hostname || undefined;
  } catch {
    return hostUri.replace(/^[a-z]+:\/\//i, '').split(':')[0] || undefined;
  }
}
