import axios from 'axios';
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000', withCredentials: true });
export function errorMessage(error) { return error.response?.data?.message || 'No se pudo conectar con el servidor.'; }
export default api;