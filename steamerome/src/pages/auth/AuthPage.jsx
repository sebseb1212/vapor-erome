import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import { errorMessage } from '../../services/api.js';

export default function AuthPage({ mode }) {
    const isRegister = mode === 'register';
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const [values, setValues] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    async function submit(e) {
        e.preventDefault(); setError(''); setBusy(true);
        try {
            if (isRegister) await register(values); else await login(values);
            navigate('/catalogo');
        } catch (err) { setError(errorMessage(err)); }
        finally { setBusy(false); }
    }
    return <section className="container auth-page"><div className="auth-side"><span className="eyebrow highlight">AquaVerse COMMUNITY</span><h1>El mejor juego es el que <em>compartís.</em></h1><p>Conectate con jugadores, descubrí títulos y escribí tus propias reseñas.</p><div className="auth-decoration">✳</div></div>
        <div className="panel auth-panel"><span className="eyebrow">{isRegister ? 'CREAR UNA CUENTA' : 'BIENVENIDO DE VUELTA'}</span><h2>{isRegister ? 'Sumate a AquaVerse' : 'Iniciar sesión'}</h2><p>{isRegister ? 'Creá tu perfil para participar en la comunidad.' : 'Ingresá para guardar juegos y publicar reseñas.'}</p>
            <form onSubmit={submit}>
                {isRegister && <label>Nombre de usuario<input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]+" value={values.username} onChange={(e) => setValues({ ...values, username: e.target.value })} placeholder="Tu usuario" /></label>}
                <label>Correo electrónico<input type="email" required value={values.email} onChange={(e) => setValues({ ...values, email: e.target.value })} placeholder="correo@ejemplo.com" /></label>
                <label>Contraseña<input type="password" minLength={isRegister ? 8 : undefined} maxLength={72} required value={values.password} onChange={(e) => setValues({ ...values, password: e.target.value })} placeholder="••••••••" /></label>
                {error && <p className="notice error">{error}</p>}
                <button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Procesando...' : isRegister ? 'Crear cuenta' : 'Ingresar'}</button>
            </form>
            <p className="auth-switch">{isRegister ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?'} <Link to={isRegister ? '/login' : '/registro'}>{isRegister ? 'Iniciá sesión' : 'Registrate'}</Link></p>
        </div>
    </section>;
}