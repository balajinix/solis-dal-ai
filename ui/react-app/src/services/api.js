import axios from 'axios';
import getFrontEndConfig from '../common/config';

const env = process.env.REACT_APP_ENV ? process.env.REACT_APP_ENV : 'dev';
const {backEndUrl} = getFrontEndConfig(env);
console.log('Backend URL:', backEndUrl);

// Create an axios instance with default config
const axiosInstance = axios.create({
  baseURL: backEndUrl,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  }
});

// Add a request interceptor
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const api = {
  login: (username, password) => axiosInstance.post('/api/login', { username, password }),
  signup: (username, password) => axiosInstance.post('/api/signup', { username, password }),
};

export default api;