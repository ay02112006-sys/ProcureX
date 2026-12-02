import axios from 'axios';
import { useEffect, useState } from 'react';

export const api = axios.create({
  baseURL: process.env.API_BASE_URL || 'http://localhost:5000/api',
  withCredentials: true,
  timeout: 15000
});

export function errorText(error) {
  return (
    error.response?.data?.error ||
    (error.code === 'ECONNABORTED'
      ? 'The request timed out. Please try again.'
      : 'Could not reach the server. Check your connection and try again.')
  );
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.startsWith('/auth/login')) {
      window.dispatchEvent(new Event('session-ended'));
    }
    return Promise.reject(error);
  }
);

export function useLoad(path) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: '', data: null });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setLoading(true);
    async function load() {
      try {
        const response = await api.get(path, { signal: controller.signal });
        setResult({ key: path.split('?')[0], data: response.data });
      } catch (err) {
        if (!controller.signal.aborted) setError(errorText(err));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [path, version]);
  const data = result.key === path.split('?')[0] ? result.data : null;
  return { data, error, loading, reload: () => setVersion((v) => v + 1) };
}
