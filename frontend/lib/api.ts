const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
  const tokenLength = token ? token.length : 0
  const tokenPreview = token ? token.substring(0, 20) + '...' : 'null'
  
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:4',message:'apiRequest called',data:{endpoint,method:options.method||'GET',hasToken:!!token,tokenLength,tokenPreview,apiBaseUrl:API_BASE_URL},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AUTH1'})}).catch(()=>{});
  // #endregion
  
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  }
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:15',message:'Token added to headers',data:{endpoint,hasAuthHeader:true},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AUTH2'})}).catch(()=>{});
    // #endregion
  } else {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:20',message:'No token found in localStorage',data:{endpoint},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AUTH3'})}).catch(()=>{});
    // #endregion
  }
  
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:25',message:'Fetch request starting',data:{url:`${API_BASE_URL}${endpoint}`,method:options.method||'GET',hasAuthHeader:!!headers['Authorization']},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AUTH4'})}).catch(()=>{});
  // #endregion
  
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })
  
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:25',message:'Fetch response received',data:{status:response.status,statusText:response.statusText,ok:response.ok},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
  // #endregion
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Request failed' }))
    
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:35',message:'API request failed',data:{endpoint,status:response.status,statusText:response.statusText,errorDetail:error.detail,hasToken:!!token},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'AUTH5'})}).catch(()=>{});
    // #endregion
    
    throw new Error(error.detail || 'Request failed')
  }
  
  const result = await response.json()
  return result
}

// Types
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
      apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    login: (email: string, password: string) =>
      apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    me: () => apiRequest('/auth/me'),
  },
  profile: {
    get: () => apiRequest('/profile'),
    update: (data: any) =>
      apiRequest('/profile', {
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
    create: (data: { course_name: string; holes: Array<{ hole_number: number; strategy: any; feedback_text?: string }>; round_feedback_text?: string }) => {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:114',message:'rounds.create called',data:{dataLength:JSON.stringify(data).length,holesCount:data.holes.length,courseName:data.course_name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
      // #endregion
      return apiRequest('/rounds', {
        method: 'POST',
        body: JSON.stringify(data),
      }).then(response => {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:120',message:'rounds.create response received',data:{responseId:response?.id,hasResponse:!!response},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        return response;
      }).catch(error => {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'lib/api.ts:126',message:'rounds.create error',data:{errorMessage:error?.message,errorString:String(error)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
        // #endregion
        throw error;
      });
    },
    list: () => apiRequest<Array<{id: number; course_name: string; round_date: string; status: string}>>('/rounds'),
  },
}
