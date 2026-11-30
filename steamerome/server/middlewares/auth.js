import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function requireAuth(req, res, next) {
    try {
        const token = req.cookies?.accessToken;
        if (!token) return res.status(401).json({ message: 'Iniciá sesión para continuar.' });
        let data;
        try { data = jwt.verify(token, process.env.JWT_SECRET); }
        catch { return res.status(401).json({ message: 'Sesión inválida o vencida.' }); }
        req.user = await User.findById(data.id);
        if (!req.user || req.user.status !== 'active') {
            return res.status(401).json({ message: 'Cuenta no disponible.' });
        }
        next();
    } catch (error) { next(error); }
}

export function requireAdmin(req, res, next) {
    if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Solo un administrador puede hacer esto.' });
    }
    next();
}