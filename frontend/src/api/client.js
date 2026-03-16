import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('kbblog_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const register = (username, displayName, password) =>
  api.post('/auth/register', { username, displayName, password }).then(r => r.data);
export const login = (username, password) =>
  api.post('/auth/login', { username, password }).then(r => r.data);
export const getMe = () => api.get('/auth/me').then(r => r.data);

// Articles
export const getArticles = (params = {}) =>
  api.get('/articles', { params }).then(r => r.data);
export const getArticle = (articleId) =>
  api.get(`/articles/${encodeURIComponent(articleId)}`).then(r => r.data);
export const getArticleForEdit = (articleId) =>
  api.get(`/articles/${encodeURIComponent(articleId)}/edit`).then(r => r.data);
export const getMyArticles = () =>
  api.get('/articles/me').then(r => r.data);
export const createArticle = (data) =>
  api.post('/articles', data).then(r => r.data);
export const updateArticle = (articleId, data) =>
  api.put(`/articles/${encodeURIComponent(articleId)}`, data).then(r => r.data);
export const deleteArticle = (articleId) =>
  api.delete(`/articles/${encodeURIComponent(articleId)}`).then(r => r.data);
export const likeArticle = (articleId) =>
  api.post(`/articles/${encodeURIComponent(articleId)}/like`).then(r => r.data);
