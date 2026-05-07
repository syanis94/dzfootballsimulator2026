import { z } from 'zod';

import { appConfig } from '@/core/config/env';
import { authTokenStorage } from '@/core/storage/auth-token-storage';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiErrorPayload = {
  issues?: Array<{
    message?: string;
    path?: Array<number | string>;
  }>;
  message?: string;
};

export async function request<T>(
  path: string,
  schema: z.ZodSchema<T>,
  init?: RequestInit,
): Promise<T> {
  const token = await authTokenStorage.get();
  const response = await fetch(`${appConfig.apiBaseUrl}${path}`, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const payload = (await response.json()) as ApiErrorPayload;
      message = formatApiErrorMessage(payload) ?? message;
    } catch {
      // Keep the default message when the server returns no JSON body.
    }
    throw new ApiError(message, response.status);
  }

  const payload: unknown = await response.json();
  return schema.parse(payload);
}

export function postJson<T>(path: string, schema: z.ZodSchema<T>, body?: unknown) {
  return request(path, schema, {
    body: body ? JSON.stringify(body) : undefined,
    method: 'POST',
  });
}

export function patchJson<T>(path: string, schema: z.ZodSchema<T>, body?: unknown) {
  return request(path, schema, {
    body: body ? JSON.stringify(body) : undefined,
    method: 'PATCH',
  });
}

export function getJson<T>(path: string, schema: z.ZodSchema<T>) {
  return request(path, schema, {
    method: 'GET',
  });
}

export function deleteJson<T>(path: string, schema: z.ZodSchema<T>) {
  return request(path, schema, {
    method: 'DELETE',
  });
}

function formatApiErrorMessage(payload: ApiErrorPayload) {
  const baseMessage = payload.message;
  const issueDetails = payload.issues
    ?.map((issue) => {
      const path = issue.path?.join('.');
      if (!path || !issue.message) {
        return issue.message ?? null;
      }

      return `${path}: ${issue.message}`;
    })
    .filter((detail): detail is string => Boolean(detail));

  if (baseMessage && issueDetails?.length) {
    return `${baseMessage} ${issueDetails.join('; ')}`;
  }

  return baseMessage;
}
