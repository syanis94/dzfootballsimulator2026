import { z } from 'zod';

import { authTokenStorage } from '@/core/storage/auth-token-storage';

import { patchJson, postJson, request } from './api-client';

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

  it('sends JSON request bodies with the expected headers', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue(null);

    await postJson('/auth/guest', z.object({ ok: z.boolean() }), {
      managerName: 'Manager DZ',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/auth/guest'),
      expect.objectContaining({
        body: JSON.stringify({ managerName: 'Manager DZ' }),
        headers: expect.objectContaining({
          Accept: 'application/json',
          'Content-Type': 'application/json',
        }),
        method: 'POST',
      }),
    );
  });

  it('sends PATCH JSON request bodies', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue(null);

    await patchJson('/clubs/me', z.object({ ok: z.boolean() }), {
      name: 'JS Akbou',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/clubs/me'),
      expect.objectContaining({
        body: JSON.stringify({ name: 'JS Akbou' }),
        method: 'PATCH',
      }),
    );
  });

  it('includes backend validation issue details in API errors', async () => {
    jest.mocked(authTokenStorage.get).mockResolvedValue(null);
    global.fetch = jest.fn().mockResolvedValue({
      json: async () => ({
        issues: [
          {
            message: 'Invalid input: expected string, received undefined',
            path: ['managerName'],
          },
        ],
        message: 'Invalid request payload.',
      }),
      ok: false,
      status: 400,
    }) as jest.Mock;

    await expect(
      postJson('/auth/guest', z.object({ ok: z.boolean() }), {
        managerName: 'Manager DZ',
      }),
    ).rejects.toThrow(
      'Invalid request payload. managerName: Invalid input: expected string, received undefined',
    );
  });
});
