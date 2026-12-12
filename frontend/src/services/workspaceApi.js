const BASE = (import.meta.env.VITE_API_URL ||
  'http://localhost:3000').replace(/\/+$/, '');

const API = BASE.endsWith('/api') ? BASE : BASE + '/api';


export async function workspaceApi(path, method = 'GET', data) {
  const response = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${localStorage.getItem('token')}`
    },
    ...(data ? { body: JSON.stringify(data) } : {})
  });

  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.error || result.message || 'Request failed');
  }

  return result;
}
