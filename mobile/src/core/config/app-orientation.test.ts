import appConfig from '../../../app.json';

describe('Expo orientation', () => {
  it('locks the mobile app in landscape mode', () => {
    expect(appConfig.expo.orientation).toBe('landscape');
  });
});
