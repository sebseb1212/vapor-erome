import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../services/api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import GameCard from '../../components/GameCard.jsx';
import AvatarSettings from '../../components/AvatarSettings.jsx';

export default function Profile({ favoritesOnly = false }) {
    const { user, refresh } = useAuth();
    const [favorites, setFavorites] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [profile, setProfile] = useState({ displayName: user.profile?.displayName || '', bio: user.profile?.bio || '' });
    const [notice, setNotice] = useState('');
    useEffect(() => {
        api.get('/api/users/me/favorites').then(({ data }) => setFavorites(data)).catch(() => setNotice('No se pudieron cargar los favoritos.'));
        if (!favoritesOnly) api.get('/api/users/me/reviews').then(({ data }) => setReviews(data)).catch(() => { });
    }, [favoritesOnly]);
    async function save(e) {
        e.preventDefault();
        try { await api.put('/api/auth/me', profile); await refresh(); setNotice('Perfil actualizado.'); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    async function removeReview(review) {
        if (!confirm('¿Retirar esta reseña?')) return;
        try {
            await api.delete(`/api/reviews/${review._id}`);
            setReviews((items) => items.filter((r) => r._id !== review._id));
            setNotice('Reseña retirada.');
        } catch (err) { setNotice(errorMessage(err)); }
    }
    return <section className="container section page-intro"><span className="eyebrow highlight">TU ESPACIO</span><h1>{favoritesOnly ? 'Mis favoritos' : 'Mi perfil'}</h1>
        {notice && <p className="notice">{notice}</p>}
        {!favoritesOnly && <AvatarSettings />}
        {!favoritesOnly && <div className="profile-grid"><div className="panel"><h2>Datos de tu cuenta</h2><p className="muted">Usuario: {user.username} · {user.email}</p>
            <form onSubmit={save}><label>Nombre para mostrar<input maxLength={70} value={profile.displayName} onChange={(e) => setProfile({ ...profile, displayName: e.target.value })} /></label>
                <label>Biografía<textarea rows="3" maxLength={250} value={profile.bio} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} /></label><button className="btn btn-primary">Guardar perfil</button></form>
        </div><div className="panel"><h2>Mis reseñas</h2>{reviews.length ? reviews.map((r) => <div className="profile-review" key={r._id}>
            <div><Link to={`/juegos/${r.gameId?._id}`}>{r.gameId?.title || 'Juego no disponible'}</Link><small>{r.sentiment === 'liked' ? 'Me gustó' : 'No me gustó'} · {r.status}</small></div>
            <button className="button-link danger-text" onClick={() => removeReview(r)}>Retirar</button></div>) : <p className="muted">Todavía no publicaste reseñas.</p>}</div></div>}
        <div className="section-heading"><div><h2>Juegos guardados</h2><p>Tu biblioteca personal de favoritos.</p></div><Link className="text-link" to="/catalogo">Explorar juegos →</Link></div>
        {favorites.length ? <div className="game-grid">{favorites.map((g) => <GameCard key={g._id} game={g} />)}</div> : <p className="notice">Todavía no guardaste ningún juego.</p>}
    </section>;
}