import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../../services/api.js';
import GameCard from '../../components/GameCard.jsx';

export default function Catalog() {
    const [params, setParams] = useSearchParams();
    const [data, setData] = useState({ items: [], pages: 0, total: 0 });
    const [tags, setTags] = useState([]);
    const [sagas, setSagas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState(params.get('q') || '');
    useEffect(() => {
        api.get('/api/tags').then(({ data }) => setTags(data)).catch(() => { });
        api.get('/api/games?limit=50&sort=saga').then(({ data }) => {
            setSagas([...new Set(data.items.map((game) => game.saga || 'Sin saga'))].sort());
        }).catch(() => { });
    }, []);
    useEffect(() => { setSearch(params.get('q') || ''); }, [params]);
    useEffect(() => {
        let current = true;
        setLoading(true); setError('');
        api.get(`/api/games?${params.toString()}`).then(({ data }) => { if (current) setData(data); })
            .catch((err) => { if (current) setError(errorMessage(err)); })
            .finally(() => { if (current) setLoading(false); });
        return () => { current = false; };
    }, [params]);
    function update(name, value) {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value); else next.delete(name);
        next.delete('page'); setParams(next);
    }
    return <section className="container section page-intro">
        <span className="eyebrow highlight">EXPLORAR</span><h1>Catálogo de videojuegos</h1>
        <p className="lead">Buscá, filtrá y encontrá tu próximo juego.</p>
        <form className="searchbar" onSubmit={(e) => { e.preventDefault(); update('q', search.trim()); }}>
            <input aria-label="Buscar videojuego" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por título..." />
            <button className="btn btn-primary">Buscar</button>
        </form>
        <div className="filters">
            <label>Saga<select value={params.get('saga') || ''} onChange={(e) => update('saga', e.target.value)}>
                <option value="">Todas las sagas</option>
                {sagas.map((saga) => <option key={saga} value={saga}>{saga === 'Sin saga' ? 'Otros juegos' : saga}</option>)}
            </select></label>
            <label>Género<select value={params.get('genre') || ''} onChange={(e) => update('genre', e.target.value)}><option value="">Todos</option>{['RPG', 'Acción', 'Aventura', 'Sandbox', 'Supervivencia', 'Hack and Slash', 'Shooter', 'Competitivo', 'Novela visual', 'Terror psicológico'].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Plataforma<select value={params.get('platform') || ''} onChange={(e) => update('platform', e.target.value)}><option value="">Todas</option>{['PC', 'Switch', 'PlayStation', 'Xbox'].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Etiqueta<select value={params.get('tag') || ''} onChange={(e) => update('tag', e.target.value)}><option value="">Todas</option>{tags.map((t) => <option key={t._id} value={t.slug}>{t.name}</option>)}</select></label>
            <label>Ordenar<select value={params.get('sort') || 'newest'} onChange={(e) => update('sort', e.target.value)}><option value="newest">Más recientes</option><option value="title">Título A-Z</option><option value="rating">Mejor puntuados</option></select></label>
        </div>
        <div className="results-line"><span>{data.total} videojuegos encontrados</span><button className="button-link" onClick={() => setParams({})}>Limpiar filtros</button></div>
        {loading ? <p className="muted">Cargando catálogo...</p> : error ? <p className="notice error">{error}</p> :
            data.items.length ? <div className="game-grid">{data.items.map((g) => <GameCard key={g._id} game={g} />)}</div> : <p className="notice">No hay juegos que coincidan con tu búsqueda.</p>}
        {data.pages > 1 && <div className="pagination">
            <button disabled={data.page <= 1} className="btn btn-outline" onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set('page', String(data.page - 1)); return n; })}>Anterior</button>
            <span>Página {data.page} de {data.pages}</span>
            <button disabled={data.page >= data.pages} className="btn btn-outline" onClick={() => setParams((p) => { const n = new URLSearchParams(p); n.set('page', String(data.page + 1)); return n; })}>Siguiente</button>
        </div>}
    </section>;
}