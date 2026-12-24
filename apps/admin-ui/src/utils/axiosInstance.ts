
import axios, {
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_GATEWAY_URL;

let isRefreshing = false;
let refreshSubscribers: (() => void)[] = [];

const handleLogout = () => {
  if (typeof window === 'undefined') return;

  const pathname = window.location.pathname;

  if (pathname === '/login' || pathname === '/') return;

  window.location.href = '/login';
};

const subscribeTokenRefresh = (callback: () => void) => {
  refreshSubscribers.push(callback);
};

const onRefreshSuccess = () => {
  refreshSubscribers.forEach((callback) => callback());
  refreshSubscribers = [];
};

const axiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    const pathname = new URL(
      originalRequest.url ?? '',
      `${BASE_URL}/`
    ).pathname;

    const excludedEndpoints = [
      '/login-user',
      '/login-seller',
      '/login-admin',
      '/register-user',
      '/signup-user',
      '/verify-user',
      '/verify-seller',
      '/logged-in-user',
      '/logged-in-seller',
      '/refresh-token',
    ];

    if (
      excludedEndpoints.some((endpoint) => pathname.endsWith(endpoint))
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        subscribeTokenRefresh(() => {
          resolve(axiosInstance(originalRequest));
        });
      });
    }

    isRefreshing = true;

    try {
      await axiosInstance.post('/refresh-token');

      isRefreshing = false;
      onRefreshSuccess();

      return axiosInstance(originalRequest);
    } catch (refreshError) {
      isRefreshing = false;
      refreshSubscribers = [];
      handleLogout();

      return Promise.reject(refreshError);
    }
  }
);

export default axiosInstance;
