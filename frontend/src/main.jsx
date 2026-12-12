
import axios from 'axios';
document.documentElement.dataset.theme = localStorage.getItem("tf-theme") || "light";

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const url = new URL(config.url, config.baseURL || window.location.origin);

  if (
    token &&
    token !== 'undefined' &&
    token !== 'null' &&
    url.origin === new URL(import.meta.env.VITE_API_URL || 'http://localhost:3000', window.location.origin).origin &&
    url.pathname.startsWith('/api/') &&
    !['/api/auth/login', '/api/auth/register'].includes(url.pathname)
  ) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
)