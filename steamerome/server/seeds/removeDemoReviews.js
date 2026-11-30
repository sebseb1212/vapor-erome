import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Review from '../models/Review.js';

try {
    await connectDB();
    const demo = await User.findOne({ email: 'ejemplo-sin-acceso@resenas.invalid' });
    if (!demo) {
        console.log('No hay una cuenta de reseñas de ejemplo. No se modificó nada.');
    } else {
        const result = await Review.deleteMany({ userId: demo._id });
        console.log(`Se eliminaron ${result.deletedCount} reseñas de ejemplo.`);
        console.log('No se modificaron reseñas de otros usuarios ni las fichas de videojuegos.');
    }
} catch (error) {
    console.error('No se pudieron limpiar las reseñas de ejemplo:', error.message);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
