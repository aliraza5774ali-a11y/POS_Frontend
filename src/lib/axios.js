import axios from 'axios'
import { API_BASE_URL } from '../config/env'

// Kept for backwards compatibility with older imports. Prefer
// ../api/axiosClient — it also attaches the JWT and handles 401s.
// This used to read a VITE_API_URL that no .env file defined, so it silently
// fell back to localhost in production builds.
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export default api
