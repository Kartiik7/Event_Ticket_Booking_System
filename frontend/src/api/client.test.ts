import { afterEach, describe, expect, it, vi } from 'vitest'
import { http, HttpResponse } from 'msw'
import { ApiError, createApiClient } from './client'
import { server } from '../test/server'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('API client', () => {
  it('uses the configured backend origin', async () => {
    vi.stubEnv('VITE_API_BASE_URL', 'https://api.example.test')
    let requestUrl: string | null = null
    server.use(
      http.get('https://api.example.test/api/private', ({ request }) => {
        requestUrl = request.url
        return HttpResponse.json({ ok: true })
      }),
    )
    const request = createApiClient({
      getToken: () => null,
      onUnauthorized: vi.fn(),
    })

    await expect(request('/api/private')).resolves.toEqual({ ok: true })
    expect(requestUrl).toBe('https://api.example.test/api/private')
  })

  it('sends the current token in the Authorization header', async () => {
    let authorization: string | null = null
    server.use(
      http.get(/\/api\/private$/, ({ request }) => {
        authorization = request.headers.get('Authorization')
        return HttpResponse.json({ ok: true })
      }),
    )
    const request = createApiClient({
      getToken: () => 'saved-token',
      onUnauthorized: vi.fn(),
    })

    await expect(request('/api/private')).resolves.toEqual({ ok: true })
    expect(authorization).toBe('Bearer saved-token')
  })

  it('parses an error envelope into an ApiError', async () => {
    server.use(
      http.get(/\/api\/invalid$/, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_INPUT', message: 'Bad request' } },
          { status: 400 },
        ),
      ),
    )
    const request = createApiClient({
      getToken: () => null,
      onUnauthorized: vi.fn(),
    })

    await expect(request('/api/invalid')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'INVALID_INPUT',
      message: 'Bad request',
      status: 400,
    })
  })

  it('calls the logout handler on a 401 response', async () => {
    server.use(
      http.get(/\/api\/private$/, () =>
        HttpResponse.json(
          { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
          { status: 401 },
        ),
      ),
    )
    const onUnauthorized = vi.fn()
    const request = createApiClient({
      getToken: () => 'expired-token',
      onUnauthorized,
    })

    await expect(request('/api/private')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })
})
