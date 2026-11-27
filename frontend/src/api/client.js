import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('forge_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('forge_refresh_token');
      if (refreshToken) {
        try {
          const res = await axios.post(`${API_BASE_URL}/api/auth/refresh/`, {
            refresh: refreshToken,
          });
          const newAccess = res.data.access;
          localStorage.setItem('forge_access_token', newAccess);
          api.defaults.headers.common['Authorization'] = `Bearer ${newAccess}`;
          originalRequest.headers['Authorization'] = `Bearer ${newAccess}`;
          return api(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem('forge_access_token');
          localStorage.removeItem('forge_refresh_token');
          window.location.href = '/login';
        }
      } else {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (credentials) => api.post('/api/auth/login/', credentials),
  register: (userData) => api.post('/api/auth/register/', userData),
  getMe: () => api.get('/api/auth/me/'),
  logout: (refresh) => api.post('/api/auth/logout/', { refresh }),
};

export const profileAPI = {
  getProfile: () => api.get('/api/profile/'),
  updateProfile: (data) => api.patch('/api/profile/', data),
  getOnboardingStatus: () => api.get('/api/onboarding/'),
  updateOnboardingStatus: (data) => api.patch('/api/onboarding/', data),
};

export const inbodyAPI = {
  uploadFile: (formData) => api.post('/api/inbody/upload/', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  saveManual: (data) => api.post('/api/inbody/manual/', data),
  confirmReport: (id, data) => api.post(`/api/inbody/${id}/confirm/`, data),
  getHistory: () => api.get('/api/inbody/history/'),
  getDetail: (id) => api.get(`/api/inbody/${id}/`),
};

export const goalsAPI = {
  getGoal: () => api.get('/api/goals/'),
  getRecommendation: () => api.post('/api/goals/recommend/'),
  selectGoal: (data) => api.post('/api/goals/select/', data),
};

export const trainingAPI = {
  getProfile: () => api.get('/api/training/profile/'),
  updateProfile: (data) => api.patch('/api/training/profile/', data),
  getPlan: () => api.get('/api/training/plan/'),
  generatePlan: (data) => api.post('/api/training/generate/', data || {}),
  getDayDetail: (id) => api.get(`/api/training/workouts/${id}/`),
  getActiveSession: () => api.get('/api/training/session/active/'),
  startSession: (workout_day_id, merge_with_day_id) => api.post('/api/training/session/start/', { workout_day_id, merge_with_day_id }),
  logSet: (sessionId, data) => api.post(`/api/training/session/${sessionId}/log-set/`, data),
  updateSet: (sessionId, setId, data) => api.patch(`/api/training/session/${sessionId}/set/${setId}/`, data),
  deleteSet: (sessionId, setId) => api.delete(`/api/training/session/${sessionId}/set/${setId}/delete/`),
  pauseSession: (sessionId) => api.post(`/api/training/session/${sessionId}/pause/`),
  resumeSession: (sessionId) => api.post(`/api/training/session/${sessionId}/resume/`),
  completeSession: (sessionId, data) => api.post(`/api/training/session/${sessionId}/complete/`, data),
  replaceExercise: (data) => api.post('/api/training/exercise/replace/', data),
  getExercises: (params) => api.get('/api/training/exercises/', { params }),
  getProgression: (exerciseId) => api.get(`/api/training/progression/${exerciseId}/`),
  getMissedStatus: () => api.get('/api/training/missed-status/'),
  shiftSchedule: () => api.post('/api/training/shift-schedule/'),
  getHistory: () => api.get('/api/training/history/'),
};

export const realtimeAPI = {
  getTicket: () => api.post('/api/realtime/ticket/'),
  getSyncState: () => api.get('/api/realtime/sync/'),
  flushOutbox: () => api.post('/api/realtime/outbox/flush/'),
};

export const nutritionAPI = {
  getProfile: () => api.get('/api/nutrition/profile/'),
  updateProfile: (data) => api.patch('/api/nutrition/profile/', data),
  getTargets: () => api.get('/api/nutrition/targets/'),
  getMealPlan: () => api.get('/api/nutrition/meal-plan/'),
  generateMealPlan: () => api.post('/api/nutrition/generate-plan/'),
  getFoods: (search) => api.get('/api/nutrition/foods/', { params: { search } }),
  addCustomFood: (data) => api.post('/api/nutrition/custom-food/', data),
  getFoodLogs: (date) => api.get('/api/nutrition/food-log/', { params: { date } }),
  logFood: (data) => api.post('/api/nutrition/food-log/', data),
  getWaterLogs: (date) => api.get('/api/nutrition/water/', { params: { date } }),
  logWater: (amount_ml) => api.post('/api/nutrition/water/', { amount_ml }),
};

export const dashboardAPI = {
  getDashboardData: () => api.get('/api/dashboard/'),
  saveMyDay: (scenario) => api.post('/api/dashboard/save-my-day/', { scenario }),
};

export const forgeChatAPI = {
  sendMessage: (message, conversation_id) => api.post('/api/forge/chat/', { message, conversation_id }),
  getConversations: () => api.get('/api/forge/conversations/'),
  getConversation: (id) => api.get(`/api/forge/conversations/${id}/`),
  createConversation: (title) => api.post('/api/forge/conversations/', { title }),
  deleteConversation: (id) => api.delete(`/api/forge/conversations/${id}/`),
  reindex: () => api.post('/api/forge/reindex/'),
  getSuggestedPrompts: () => api.get('/api/forge/suggested/'),
};

export const evolveAPI = {
  getOverview: () => api.get('/api/evolve/'),
  getHistory: () => api.get('/api/evolve/history/'),
  compareScans: (scan_a_id, scan_b_id) => api.post('/api/evolve/compare/', { scan_a_id, scan_b_id }),
  logMeasurement: (data) => api.post('/api/progress/', data),
};

export const healthAPI = {
  getHealth: () => api.get('/api/health/'),
  getOllamaHealth: () => api.get('/api/health/ollama/'),
  getChromaHealth: () => api.get('/api/health/chromadb/'),
};

export default api;
