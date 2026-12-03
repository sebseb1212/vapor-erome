import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api.js';
import GameCard from '../../components/GameCard.jsx';

export default function Home() {
    const [games, setGames] = useState([]);
    const [total, setTotal] = useState(null);
    const [error, setError] = useState('');
    const welcomeRef = useRef(null);

    // Carga del catálogo: se conserva el comportamiento de la versión anterior.
    useEffect(() => {
        let alive = true;
        api.get('/api/games?sort=rating&limit=6')
            .then(({ data }) => {
                if (alive) {
                    setGames(data.items);
                    setTotal(data.total);
                }
            })
            .catch(() => {
                if (alive) setError('No se pudo cargar el catálogo. Revisá que el backend esté funcionando.');
            });
        return () => { alive = false; };
    }, []);

    // El efecto se monta únicamente en Inicio: no afecta otras páginas.
    useEffect(() => {
        const welcome = welcomeRef.current;
        if (!welcome) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        let frame = null;

        const updateFade = () => {
            frame = null;
            if (reducedMotion.matches) {
                welcome.style.setProperty('--aqua-opacity', '1');
                welcome.style.setProperty('--aqua-blur', '0px');
                welcome.style.setProperty('--aqua-scale', '1');
                return;
            }

            const start = window.scrollY + welcome.getBoundingClientRect().top;
            const travelled = Math.max(0, window.scrollY - start);
            const fadeDistance = Math.max(260, welcome.offsetHeight * 0.68);
            const progress = Math.min(1, travelled / fadeDistance);

            welcome.style.setProperty('--aqua-opacity', String(1 - progress));
            welcome.style.setProperty('--aqua-blur', `${Math.round(progress * 6)}px`);
            welcome.style.setProperty('--aqua-scale', String(1 + progress * 0.025));
        };

        const scheduleFade = () => {
            if (frame === null) frame = window.requestAnimationFrame(updateFade);
        };

        scheduleFade();
        window.addEventListener('scroll', scheduleFade, { passive: true });
        window.addEventListener('resize', scheduleFade);
        reducedMotion.addEventListener?.('change', scheduleFade);

        return () => {
            window.removeEventListener('scroll', scheduleFade);
            window.removeEventListener('resize', scheduleFade);
            reducedMotion.removeEventListener?.('change', scheduleFade);
            if (frame !== null) window.cancelAnimationFrame(frame);
        };
    }, []);

    return <>
        <section ref={welcomeRef} className="hero container aero-hero aquaverse-welcome" aria-labelledby="aquaverse-welcome-title">
            <div className="aquaverse-welcome-scene" aria-hidden="true">
                <img
                    className="aqua-bg-image aqua-bg-day"
                    src="/assets/backgrounds/aquaverse-ciudad-aero.jpg"
                    alt=""
                    width="736"
                    height="414"
                    fetchPriority="high"
                    decoding="async"
                />
                <img
                    className="aqua-bg-image aqua-bg-dark"
                    src="/assets/backgrounds/aquaverse-dark-aero.webp"
                    alt=""
                    width="1000"
                    height="563"
                    decoding="async"
                />
            </div>
            <div className="hero-copy aquaverse-welcome-copy">
                <span className="pill aero-pill"><span className="online-dot" /> BIENVENIDO A AQUAVERSE</span>
                <h1 id="aquaverse-welcome-title">Un mundo de juegos en <em>AquaVerse.</em></h1>
                <p>Explorá videojuegos, descubrí sagas, leé reseñas con personalidad y compartí tu opinión. Un rincón para disfrutar lo mejor de cada aventura.</p>
                <div className="hero-actions">
                    <Link className="btn btn-primary" to="/catalogo">Explorar catálogo <span aria-hidden="true">↗</span></Link>
                    <Link className="btn btn-outline" to="/sagas">Ver las sagas</Link>
                    <Link className="btn btn-ghost" to="/foro">Proponer un juego ✦</Link>
                </div>
                <div className="hero-metrics" aria-label="Información de la plataforma">
                    <div><strong>{total ?? '—'}</strong><small>Videojuegos</small></div>
                    <div><strong>100%</strong><small>Opiniones de la comunidad</small></div>
                    <div><strong>∞</strong><small>Historias por descubrir</small></div>
                </div>
            </div>


        </section>

        <section className="container section aero-feature-section">
            <div className="section-heading"><div>
                <span className="eyebrow highlight">DESCUBRÍ TU PRÓXIMO JUEGO</span>
                <h2>Destacados de la comunidad</h2>
                <p>Elegí un juego, leé la reseña editorial y compartí tu experiencia.</p>
            </div><Link to="/catalogo" className="text-link">Explorar todos →</Link></div>
            {error && <p className="notice error">{error}</p>}
            <div className="game-grid aero-game-grid">{games.map((game) => <GameCard key={game._id} game={game} />)}</div>
            {!error && !games.length && <p className="muted">Cargando videojuegos...</p>}
        </section>

        <section className="container community-banner aero-banner">
            <div><span className="eyebrow highlight">RESEÑAS Y SAGAS</span><h2>Tu historia como jugador también cuenta.</h2>
                <p>Una buena reseña ayuda a otros a descubrir algo nuevo. Escribí la tuya y compartí lo que te pareció cada juego.</p></div>
            <Link to="/foro" className="btn btn-primary">Sugerir un videojuego ↗</Link>
        </section>
    </>;
}