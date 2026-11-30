import { createContext, useContext, useEffect, useState } from 'react';
import api from './../../services/api.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        api.get('/api/auth/me').then(({ data }) => setUser(data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
    }, []);
    const login = async (credentials) => {
        const { data } = await api.post('/api/auth/login', credentials);
        setUser(data.user);
    };
    const register = async (values) => {
        const { data } = await api.post('/api/auth/register', values);
        setUser(data.user);
    };
    const logout = async () => {
        await api.post('/api/auth/logout');
        setUser(null);
    };
    const refresh = async () => {
        const { data } = await api.get('/api/auth/me');
        setUser(data.user);
    };
    return <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
        {children}
    </AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }