import { resolveApiBaseUrl } from './api-base-url';

describe('resolveApiBaseUrl', () => {
  it('keeps localhost for web', () => {
    expect(
      resolveApiBaseUrl({
        configuredUrl: 'http://localhost:4000/api',
        platform: 'web',
      }),
    ).toBe('http://localhost:4000/api');
  });

  it('uses the Expo host address on native devices', () => {
    expect(
      resolveApiBaseUrl({
        configuredUrl: 'http://localhost:4000/api',
        hostUri: '192.168.100.52:8081',
        platform: 'android',
      }),
    ).toBe('http://192.168.100.52:4000/api');
  });

  it('uses the Expo host address when hostUri includes a protocol', () => {
    expect(
      resolveApiBaseUrl({
        configuredUrl: 'http://localhost:4000/api',
        hostUri: 'exp://192.168.100.52:8081',
        platform: 'android',
      }),
    ).toBe('http://192.168.100.52:4000/api');
  });
});
