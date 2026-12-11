const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }))

    throw new Error(error.detail || 'Request failed')
  }
  
  return (await response.json()) as T
}

// Types
interface TokenResponse {
  access_token: string
  token_type: string
}

interface UserResponse {
  id: number
  email: string
}

export interface ProfileResponse {
  user_id: number
  handicap: number | null
  club_ranges: Record<string, number> | null
  club_confidence: Record<string, number> | null
  playstyle_preferences: Record<string, unknown> | null
}

interface RoundResponse {
  id: number
  course_name: string
  round_date: string
  status: string
}

interface HazardInfo {
  type: string
  location: string
}

interface HoleDescriptionRequest {
  par: number
  yardage: number
  hazards?: HazardInfo[]
  wind?: string
  lie_conditions?: string
}

interface ShotStrategyResponse {
  club: string
  target: string
  reasoning: string
}

interface HoleStrategyResponse {
  teebox_strategy: ShotStrategyResponse
  fairway_strategy?: ShotStrategyResponse
  chip_strategy?: ShotStrategyResponse
}

export const api = {
  auth: {
    register: (email: string, password: string) =>
      apiRequest<TokenResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    login: (email: string, password: string) =>
      apiRequest<TokenResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    me: () => apiRequest<UserResponse>('/auth/me'),
  },
  profile: {
    get: () => apiRequest<ProfileResponse>('/profile'),
    update: (data: Partial<Omit<ProfileResponse, 'user_id'>>) =>
      apiRequest<ProfileResponse>('/profile', {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
  },
  strategy: {
    get: (data: HoleDescriptionRequest) =>
      apiRequest<HoleStrategyResponse>('/strategy', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  },
  rounds: {
    create: (data: {
      course_name: string
      holes: Array<{ hole_number: number; strategy: unknown; feedback_rating?: number; feedback_text?: string }>
      round_feedback_text?: string
    }) =>
      apiRequest<RoundResponse>('/rounds', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    list: () => apiRequest<RoundResponse[]>('/rounds'),
  },
}
