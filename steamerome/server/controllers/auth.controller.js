import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const publicUser = (user) => ({
    id: user._id, username: user.username, email: user.email,
    role: user.role, isOwner: Boolean(user.isOwner), profile: user.profile,
});
const cookieOptions = () => ({
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000, path: '/',
});
function startSession(res, user) {
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.cookie('accessToken', token, cookieOptions());
}
export async function register(req, res) {
    const { username, email, password } = req.body || {};
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(username || '') ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '') ||
        typeof password !== 'string' || password.length < 8 || password.length > 72) {
        return res.status(400).json({ message: 'Usuario de 3 a 30 caracteres, correo válido y contraseña de 8 a 72 caracteres.' });
    }
    const user = await User.create({
        username, email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12),
        role: 'user',
    });
    startSession(res, user);
    res.status(201).json({ user: publicUser(user) });
}
export async function login(req, res) {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: 'Ingresá correo y contraseña.' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    const valid = user && user.status === 'active' && await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ message: 'Credenciales incorrectas o cuenta no disponible.' });
    startSession(res, user);
    res.json({ user: publicUser(user) });
}
export function logout(req, res) {
    res.clearCookie('accessToken', { path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    res.json({ message: 'Sesión cerrada.' });
}
export function me(req, res) { res.json({ user: publicUser(req.user) }); }
export async function updateProfile(req, res) {
    const { displayName, bio } = req.body || {};
    if (typeof displayName !== 'string' || typeof bio !== 'string' || displayName.length > 70 || bio.length > 250) {
        return res.status(400).json({ message: 'Perfil inválido.' });
    }
    // No reemplazar el subdocumento: así no se borra el avatar al editar la biografía.
    req.user.profile.displayName = displayName.trim();
    req.user.profile.bio = bio.trim();
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}

// Para la versión beta se guardan avatares JPEG/PNG/WEBP de hasta 150 KiB
// en MongoDB. No hace falta filesystem compartido ni librerías de uploads.
export async function updateAvatar(req, res) {
    const data = req.body?.avatarData;
    if (typeof data !== 'string' || data.length > 230000) {
        return res.status(400).json({ message: 'La foto debe ser una imagen pequeña.' });
    }
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
    if (!match) return res.status(400).json({ message: 'Usá una imagen JPG, PNG o WEBP.' });
    const raw = Buffer.from(match[2], 'base64');
    if (raw.length > 150 * 1024 || raw.length < 32 || raw.toString('base64') !== match[2]) {
        return res.status(400).json({ message: 'Imagen inválida o demasiado pesada (máximo 150 KB).' });
    }
    const jpeg = raw[0] === 0xff && raw[1] === 0xd8 && raw[2] === 0xff;
    const png = raw.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'));
    const webp = raw.toString('ascii', 0, 4) === 'RIFF' && raw.toString('ascii', 8, 12) === 'WEBP';
    if (!(match[1] === 'jpeg' && jpeg || match[1] === 'png' && png || match[1] === 'webp' && webp)) {
        return res.status(400).json({ message: 'El archivo no coincide con el formato de la imagen.' });
    }
    req.user.profile.avatarData = data;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}
export async function resetAvatar(req, res) {
    req.user.profile.avatarData = '';
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}
export async function updateAvatarColor(req, res) {
    const color = req.body?.avatarVariant;
    if (!Number.isInteger(color) || color < 0 || color > 7) {
        return res.status(400).json({ message: 'Elegí un color válido.' });
    }
    req.user.profile.avatarVariant = color;
    req.user.profile.avatarData = ''; // elegir un color vuelve al avatar Aero
    await req.user.save();
    res.json({ user: publicUser(req.user) });
}