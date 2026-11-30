import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../services/api.js';
import GameCard from '../../components/GameCard.jsx';

const MAIN_SAGAS = [
    { name: 'Uncharted', description: 'Aventuras, tesoros y exploración con Nathan Drake.' },
    { name: 'Devil May Cry', description: 'Combates de acción y estilo, desde Dante hasta Nero y V.' },
];

export default function Sagas() {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        api.get('/api/games?sort=saga&limit=50')
            .then(({ data }) => { if (active) setGames(data.items); })
            .catch((err) => { if (active) setError(errorMessage(err)); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    const sections = useMemo(() => {
        const grouped = new Map();
        for (const game of games) {
            const key = game.saga?.trim() || 'Sin saga';
            if (!grouped.has(key)) grouped.set(key, []);
            grouped.get(key).push(game);
        }
        for (const items of grouped.values()) {
            items.sort((a, b) => (a.sagaOrder || 0) - (b.sagaOrder || 0) || a.title.localeCompare(b.title));
        }
        const main = MAIN_SAGAS.map(({ name, description }) => ({ name, description, items: grouped.get(name) || [] }))
            .filter((section) => section.items.length);
        const extra = [...grouped.entries()]
            .filter(([name]) => name !== 'Sin saga' && !MAIN_SAGAS.some((s) => s.name === name))
            .map(([name, items]) => ({ name, description: 'Explorá los juegos de esta franquicia.', items }));
        const other = grouped.get('Sin saga') || [];
        if (other.length) extra.push({ name: 'Otros videojuegos', description: 'Títulos que podés explorar por separado.', items: other });
        return [...main, ...extra];
    }, [games]);

    return <section className="container section page-intro saga-page">
        <span className="eyebrow highlight">FRANQUICIAS Y COLECCIONES</span>
        <h1>Explorar por sagas</h1>
        <p className="lead">Encontrá los juegos de una misma saga en orden y entrá a sus reseñas.</p>
        {loading && <p className="muted">Cargando sagas...</p>}
        {error && <p className="notice error">{error}</p>}
        {!loading && !error && !sections.length && <p className="notice">Todavía no hay videojuegos disponibles.</p>}
        {sections.map((section) => <div className="saga-section" key={section.name}>
            <div className="section-heading">
                <div>
                    <span className="eyebrow">{section.items.length} VIDEOJUEGOS</span>
                    <h2>{section.name}</h2>
                    <p>{section.description}</p>
                </div>
                <Link className="text-link" to={`/catalogo?saga=${encodeURIComponent(section.name === 'Otros videojuegos' ? 'Sin saga' : section.name)}`}>
                    Filtrar saga →
                </Link>
            </div>
            <div className="game-grid">{section.items.map((game) => <GameCard game={game} key={game._id} />)}</div>
        </div>)}
    </section>;
}