export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

interface ApiClientOptions {
  getToken: () => string | null
  onUnauthorized: () => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function createApiClient({ getToken, onUnauthorized }: ApiClientOptions) {
  return async function request<T>(
    path: string,
    init: RequestInit = {},
  ): Promise<T> {
    const headers = new Headers(init.headers)
    const token = getToken()

    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }

    const apiOrigin =
      import.meta.env.VITE_API_BASE_URL || window.location.origin
    const response = await fetch(new URL(path, apiOrigin), {
      ...init,
      headers,
    })

    if (response.status === 401) {
      onUnauthorized()
    }

    if (!response.ok) {
      const bodyText = await response.text()
      let body: unknown

      if (bodyText) {
        try {
          body = JSON.parse(bodyText) as unknown
        } catch (error) {
          if (!(error instanceof SyntaxError)) {
            throw error
          }
        }
      }

      const error = isRecord(body) ? body.error : undefined
      const code =
        isRecord(error) && typeof error.code === 'string'
          ? error.code
          : `HTTP_${response.status}`
      const message =
        isRecord(error) && typeof error.message === 'string'
          ? error.message
          : `Request failed with status ${response.status}`

      throw new ApiError(response.status, code, message)
    }

    if (response.status === 204) {
      return undefined as T
    }

    return (await response.json()) as T
  }
}
