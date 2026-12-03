import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../pages/auth/AuthContext.jsx';
import UserAvatar from './UserAvatar.jsx';
import { useEffect, useState } from 'react';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [menuOpen, setMenuOpen] = useState(false);
    // La elección visual se mantiene aunque se cierre o recargue la página.
    const [core, setCore] = useState(() => {
        try {
            return window.localStorage.getItem('aquaverse-core') === 'dark' ? 'dark' : 'day';
        } catch {
            return 'day';
        }
    });

    useEffect(() => {
        try { window.localStorage.setItem('aquaverse-core', core); }
        catch { /* La página funciona incluso si el navegador bloquea el almacenamiento. */ }
    }, [core]);

    // Cambia el favicon junto con el CORE. No aplica filtros ni efectos al logo.
    useEffect(() => {
        const favicon = document.getElementById('aquaverse-favicon');
        if (favicon) {
            favicon.href = core === 'dark'
                ? '/assets/branding/favicon-32-dark.png'
                : '/assets/branding/favicon-32.png';
        }
        const themeColor = document.querySelector('meta[name="theme-color"]');
        if (themeColor) themeColor.content = core === 'dark' ? '#07110b' : '#103b57';
    }, [core]);


    // Cerramos el menú al cambiar de página (y al tocar de nuevo el enlace actual).
    useEffect(() => {
        setMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!menuOpen) return;
        const onEscape = (event) => {
            if (event.key === 'Escape') setMenuOpen(false);
        };
        window.addEventListener('keydown', onEscape);

        // No dejar que el contenido de fondo se desplace detrás del menú móvil.
        const isMobile = window.matchMedia('(max-width: 1280px)').matches;
        const previousOverflow = document.body.style.overflow;
        if (isMobile) document.body.style.overflow = 'hidden';
        const onResize = () => {
            if (window.innerWidth > 1280) setMenuOpen(false);
        };
        window.addEventListener('resize', onResize);
        return () => {
            window.removeEventListener('keydown', onEscape);
            window.removeEventListener('resize', onResize);
            document.body.style.overflow = previousOverflow;
        };
    }, [menuOpen]);

    function closeMenu() { setMenuOpen(false); }

    async function signOut() {
        closeMenu();
        try { await logout(); navigate('/'); }
        catch { alert('No se pudo cerrar la sesión.'); }
    }

    return <div className="site-shell aero-shell" data-core={core}>
        <header className="topbar aero-topbar">
            <div className="topbar-inner container">
                <NavLink to="/" className="brand aero-brand" aria-label="AquaVerse, ir al inicio">
                    <img
                        className="aquaverse-brand-icon"
                        src={core === 'dark'
                            ? '/assets/branding/aquaverse-icon-dark.png'
                            : '/assets/branding/aquaverse-icon.webp'}
                        width="46"
                        height="46"
                        alt=""
                        decoding="async"
                    />
                    <span className="aquaverse-brand-wordmark">Aqua<span className="brand-accent">Verse</span></span>
                    <small>BETA</small>
                </NavLink>
                <button
                    type="button"
                    className="aero-menu-toggle"
                    aria-controls="aquaverse-navigation"
                    aria-expanded={menuOpen}
                    aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
                    onClick={() => setMenuOpen(open => !open)}
                >
                    <span className="aero-menu-lines" aria-hidden="true" />
                    <span className="aero-menu-label" aria-hidden="true">Menú</span>
                </button>
                <div
                    id="aquaverse-navigation"
                    className={`aero-navigation-group ${menuOpen ? 'is-open' : ''}`}
                >
                    <nav className="nav-links aero-nav" aria-label="Navegación principal">
                        <NavLink to="/" end onClick={closeMenu}>Inicio</NavLink>
                        <NavLink to="/catalogo" onClick={closeMenu}>Tienda de juegos</NavLink>
                        <NavLink to="/sagas" onClick={closeMenu}>Sagas</NavLink>
                        <NavLink to="/foro" onClick={closeMenu}>Foro · Sugerir juegos</NavLink>
                        {user && <NavLink to="/favoritos" onClick={closeMenu}>Mi biblioteca</NavLink>}
                        {user?.role === 'admin' && <NavLink to="/admin" onClick={closeMenu}>Panel admin</NavLink>}
                    </nav>
                    <div className="nav-actions">
                        <div className="aero-core-switch" role="group" aria-label="Cambiar estilo visual de AquaVerse">
                            <span className="aero-core-label" aria-hidden="true">CORE</span>
                            <button
                                type="button"
                                className={`aero-core-option ${core === 'day' ? 'is-active' : ''}`}
                                title="Frutiger Aero — día"
                                aria-label="Activar Frutiger Aero luminoso"
                                aria-pressed={core === 'day'}
                                onClick={() => setCore('day')}
                            >☀️</button>
                            <button
                                type="button"
                                className={`aero-core-option ${core === 'dark' ? 'is-active' : ''}`}
                                title="Dark Aero — noche"
                                aria-label="Activar Dark Aero nocturno"
                                aria-pressed={core === 'dark'}
                                onClick={() => setCore('dark')}
                            >🌙</button>
                        </div>
                        {user ? <>
                            <NavLink to="/perfil" className="user-link aero-user-link" onClick={closeMenu}>
                                <UserAvatar user={user} size="xs" />
                                {user.profile?.displayName || user.username}
                                {user.isOwner && <span className="role-chip owner-chip">Principal</span>}
                            </NavLink>
                            <button type="button" className="btn btn-ghost btn-small" onClick={signOut}>Salir</button>
                        </> : <>
                            <NavLink to="/login" className="btn btn-ghost btn-small" onClick={closeMenu}>Ingresar</NavLink>
                            <NavLink to="/registro" className="btn btn-primary btn-small" onClick={closeMenu}>Crear cuenta</NavLink>
                        </>}
                    </div>
                </div>
            </div>
            {menuOpen && (
                <button
                    type="button"
                    className="aero-menu-backdrop"
                    aria-label="Cerrar menú"
                    onClick={closeMenu}
                />
            )}
        </header>
        <main><Outlet /></main>
        <footer className="footer aero-footer"><div className="container footer-inner">
            <span>© AquaVerse · Plataforma escolar de reseñas</span>
            <span>Diseño inspirado en la estética Frutiger Aero y la navegación de Steam</span>
        </div></footer>
    </div>;
}