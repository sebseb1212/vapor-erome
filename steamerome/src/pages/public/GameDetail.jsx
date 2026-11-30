import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../services/api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import ReviewItem from '../../components/ReviewItem.jsx';
import GameArtwork from '../../components/GameArtwork.jsx';

const empty = { content: '', sentiment: 'liked', score: '', tags: [], containsSpoiler: false };
export default function GameDetail() {
    const { id } = useParams();
    const { user } = useAuth();
    const [game, setGame] = useState(null);
    const [reviews, setReviews] = useState([]);
    const [tags, setTags] = useState([]);
    const [favorite, setFavorite] = useState(false);
    const [form, setForm] = useState(empty);
    const [editing, setEditing] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    async function reload() {
        const [g, r] = await Promise.all([api.get(`/api/games/${id}`), api.get(`/api/games/${id}/reviews`)]);
        setGame(g.data); setReviews(r.data.items);
    }
    useEffect(() => {
        let alive = true;
        setGame(null); setError(''); setForm(empty); setEditing(null);
        Promise.all([api.get(`/api/games/${id}`), api.get(`/api/games/${id}/reviews`), api.get('/api/tags')])
            .then(([g, r, t]) => { if (alive) { setGame(g.data); setReviews(r.data.items); setTags(t.data); } })
            .catch((err) => { if (alive) setError(errorMessage(err)); });
        return () => { alive = false; };
    }, [id]);
    useEffect(() => {
        if (!user) { setFavorite(false); return; }
        api.get('/api/users/me/favorites').then(({ data }) => setFavorite(data.some((g) => g._id === id))).catch(() => setFavorite(false));
    }, [id, user]);
    async function changeFavorite() {
        try { if (favorite) await api.delete(`/api/favorites/${id}`); else await api.post(`/api/favorites/${id}`); setFavorite(!favorite); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    function toggleTag(tagId) {
        setForm((f) => ({ ...f, tags: f.tags.includes(tagId) ? f.tags.filter((x) => x !== tagId) : [...f.tags, tagId] }));
    }
    async function submitReview(e) {
        e.preventDefault(); setError(''); setNotice('');
        try {
            if (editing) await api.put(`/api/reviews/${editing}`, { ...form });
            else await api.post('/api/reviews', { ...form, gameId: id });
            setForm(empty); setEditing(null); setNotice('Reseña guardada correctamente.');
            await reload();
        } catch (err) { setError(errorMessage(err)); }
    }
    function editReview(review) {
        setEditing(review._id);
        setForm({
            content: review.content, sentiment: review.sentiment, score: review.score ?? '',
            tags: review.tags?.map((t) => t._id || t) || [], containsSpoiler: review.containsSpoiler
        });
        document.getElementById('form-resena')?.scrollIntoView({ behavior: 'smooth' });
    }
    async function deleteReview(review) {
        if (!confirm('¿Retirar esta reseña de la página?')) return;
        try { await api.delete(`/api/reviews/${review._id}`); setNotice('Reseña retirada.'); await reload(); }
        catch (err) { setError(errorMessage(err)); }
    }
    if (error && !game) return <section className="container section"><p className="notice error">{error}</p><Link to="/catalogo">Volver al catálogo</Link></section>;
    if (!game) return <section className="container section"><p className="muted">Cargando videojuego...</p></section>;
    return <section className="container section detail-page">
        <Link to="/catalogo" className="text-link">← Volver al catálogo</Link>
        <div className="detail-header">
            <div className="detail-cover"><GameArtwork game={game} loading="eager" /></div>
            <div className="detail-info"><span className="eyebrow highlight">FICHA DEL VIDEOJUEGO</span><h1>{game.title}</h1>
                <div className="tag-list">{game.saga && game.saga !== 'Sin saga' && <Link className="tag" to={`/catalogo?saga=${encodeURIComponent(game.saga)}`}>Saga: {game.saga}</Link>}{game.genres?.map((g) => <span key={g} className="tag">{g}</span>)}</div>
                <p className="lead">{game.description}</p>
                <div className="detail-stats"><div><strong>{game.averageScore == null ? '—' : Number(game.averageScore).toFixed(1)}</strong><small>Promedio / 10</small></div><div><strong>{game.reviewCount}</strong><small>Reseñas</small></div></div>
                <dl className="game-meta"><div><dt>Lanzamiento</dt><dd>{game.releaseDate ? new Date(game.releaseDate).getUTCFullYear() : '—'}</dd></div><div><dt>Desarrollador</dt><dd>{game.developer || '—'}</dd></div><div><dt>Plataformas</dt><dd>{game.platforms?.join(', ') || '—'}</dd></div></dl>
                {user ? <button className={`btn ${favorite ? 'btn-outline' : 'btn-primary'}`} onClick={changeFavorite}>{favorite ? '♥ Quitar de favoritos' : '♡ Agregar a favoritos'}</button> : <Link className="btn btn-outline" to="/login">Ingresá para guardar en favoritos</Link>}
            </div>
        </div>
        {game.mainReview?.trim() && (
            <article className="panel editorial-review">
                <span className="eyebrow highlight">RESEÑA PRINCIPAL · STEAMTWO</span>
                <h2>Mi reseña de {game.title}</h2>
                <p className="editorial-review-text">{game.mainReview}</p>
            </article>
        )}
        {notice && <p className="notice success">{notice}</p>}
        <div className="detail-grid">
            <div><div className="section-heading"><div><span className="eyebrow highlight">LA COMUNIDAD OPINA</span><h2>Reseñas de jugadores</h2></div><span className="muted">{reviews.length} en esta página</span></div>
                {reviews.length ? reviews.map((r) => <ReviewItem key={r._id} review={r} onEdit={editReview} onDelete={deleteReview} />) : <p className="notice">Todavía no hay reseñas. ¡Sé el primero!</p>}
            </div>
            <aside id="form-resena" className="review-form panel"><h2>{editing ? 'Editar tu reseña' : 'Escribí tu reseña'}</h2><p>Compartí tu experiencia con otros jugadores.</p>
                {user ? <form onSubmit={submitReview}>
                    <label>¿Te gustó el juego?<select value={form.sentiment} onChange={(e) => setForm({ ...form, sentiment: e.target.value })}><option value="liked">Sí, me gustó</option><option value="disliked">No me gustó</option></select></label>
                    <label>Tu opinión<textarea rows="6" minLength="10" maxLength="5000" required placeholder="¿Qué te pareció? (mínimo 10 caracteres)" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></label>
                    <label>Puntuación (opcional)<select value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })}><option value="">Sin puntuación</option>{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}/10</option>)}</select></label>
                    <span className="form-label">Etiquetas</span><div className="tag-picker">{tags.map((t) => <button key={t._id} type="button" className={form.tags.includes(t._id) ? 'tag selected' : 'tag'} onClick={() => toggleTag(t._id)}>{t.name}</button>)}</div>
                    <label className="checkbox-line"><input type="checkbox" checked={form.containsSpoiler} onChange={(e) => setForm({ ...form, containsSpoiler: e.target.checked })} /> Contiene spoilers</label>
                    {error && <p className="notice error">{error}</p>}
                    <button className="btn btn-primary" type="submit">{editing ? 'Guardar cambios' : 'Publicar reseña'}</button>
                    {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(empty); }}>Cancelar edición</button>}
                </form> : <div><p>Necesitás una cuenta para publicar opiniones.</p><Link className="btn btn-primary" to="/login">Iniciar sesión</Link></div>}
            </aside>
        </div>
    </section>;
}