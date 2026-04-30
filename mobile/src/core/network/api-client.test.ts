import { z } from 'zod';

import { authTokenStorage } from '@/core/storage/auth-token-storage';

import { request } from './api-client';

jest.mock('@/core/storage/auth-token-storage', () => ({
  authTokenStorage: {
    get: jest.fn(),
  },
}));

describe('api-client', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      json: async () => ({ ok: true }),
      ok: true,
    }) as jest.Mock;
  });

  it('sends the stored access token on API requests', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue('session-token');

    await request('/secure', z.object({ ok: z.boolean() }));

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/secure'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer session-token',
        }),
      }),
    );
  });
});
