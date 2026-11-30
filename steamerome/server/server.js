import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes('COLOCA_AQUI')) {
    throw new Error('Configurá un JWT_SECRET seguro de al menos 32 caracteres en .env');
}
await connectDB();
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API en http://localhost:${port}`));