import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

try {
    const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(ADMIN_USERNAME || '') ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL || '') ||
        !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
        throw new Error('Configurá ADMIN_USERNAME, ADMIN_EMAIL y ADMIN_PASSWORD (mínimo 12 caracteres) temporalmente en server/.env');
    }
    await connectDB();
    if (await User.exists({ $or: [{ email: ADMIN_EMAIL.toLowerCase() }, { username: ADMIN_USERNAME }] })) {
        throw new Error('Ese usuario o correo ya existe. No se modificó ninguna cuenta.');
    }
    await User.create({
        username: ADMIN_USERNAME, email: ADMIN_EMAIL.toLowerCase(),
        passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'admin', status: 'active'
    });
    console.log('Administrador creado. Quitá ADMIN_PASSWORD del archivo .env.');
} catch (err) { console.error(err.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }