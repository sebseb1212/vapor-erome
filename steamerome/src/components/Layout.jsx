import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../pages/auth/AuthContext.jsx';
import UserAvatar from './UserAvatar.jsx';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    async function signOut() {
        try { await logout(); navigate('/'); }
        catch { alert('No se pudo cerrar la sesión.'); }
    }

    return <div className="site-shell aero-shell">
        <header className="topbar aero-topbar">
            <div className="topbar-inner container">
                <NavLink to="/" className="brand aero-brand" aria-label="SteamTwo, ir al inicio">
                    <img
                        className="steamtwo-brand-icon"
                        src="steamerome/public/assets/branding/steamtwo-icon.png"
                        width="46"
                        height="46"
                        alt="?"
                        decoding="async"
                    />
                    <span className="steamtwo-brand-wordmark">Steam<span className="brand-accent">Two</span></span>
                    <small>BETA</small>
                </NavLink>
                <nav className="nav-links aero-nav" aria-label="Navegación principal">
                    <NavLink to="/" end>Inicio</NavLink>
                    <NavLink to="/catalogo">Tienda de juegos</NavLink>
                    <NavLink to="/sagas">Sagas</NavLink>
                    <NavLink to="/foro">Foro · Sugerir juegos</NavLink>
                    {user && <NavLink to="/favoritos">Mi biblioteca</NavLink>}
                    {user?.role === 'admin' && <NavLink to="/admin">Panel admin</NavLink>}
                </nav>
                <div className="nav-actions">
                    {user ? <>
                        <NavLink to="/perfil" className="user-link aero-user-link">
                            <UserAvatar user={user} size="xs" />
                            {user.profile?.displayName || user.username}
                            {user.isOwner && <span className="role-chip owner-chip">Principal</span>}
                        </NavLink>
                        <button type="button" className="btn btn-ghost btn-small" onClick={signOut}>Salir</button>
                    </> : <>
                        <NavLink to="/login" className="btn btn-ghost btn-small">Ingresar</NavLink>
                        <NavLink to="/registro" className="btn btn-primary btn-small">Crear cuenta</NavLink>
                    </>}
                </div>
            </div>
        </header>
        <main><Outlet /></main>
        <footer className="footer aero-footer"><div className="container footer-inner">
            <span>© SteamTwo · Plataforma escolar de reseñas</span>
            <span>Diseño inspirado en la estética Frutiger Aero y la navegación de Steam</span>
        </div></footer>
    </div>;
}
