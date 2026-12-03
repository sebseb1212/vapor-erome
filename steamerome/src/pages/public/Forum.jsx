import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import UserAvatar from '../../components/UserAvatar.jsx';
import api, { errorMessage } from '../../services/api.js';
import '../../styles/forum-delete-modal.css';

const statusLabels = { pending: 'Pendiente', reviewing: 'En revisión', added: 'Agregado al catálogo', rejected: 'No incorporado' };
const empty = { gameTitle: '', saga: '', content: '' };
const formatDate = (date) => new Date(date).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Forum() {
    const { user } = useAuth();
    const [params, setParams] = useSearchParams();
    const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 0 });
    const [search, setSearch] = useState(params.get('q') || '');
    const [form, setForm] = useState(empty);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [opened, setOpened] = useState({});
    const [comments, setComments] = useState({});
    const [drafts, setDrafts] = useState({});
    // Una única confirmación para retirar propuestas y respuestas del foro.
    const [removal, setRemoval] = useState(null);
    const [removing, setRemoving] = useState(false);
    const [removalError, setRemovalError] = useState('');
    const cancelRemovalRef = useRef(null);
    const removalDialogRef = useRef(null);
    const removingRef = useRef(false);

    useEffect(() => { removingRef.current = removing; }, [removing]);

    useEffect(() => {
        if (!removal) return;
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        cancelRemovalRef.current?.focus();

        function handleModalKeys(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                if (!removingRef.current) setRemoval(null);
            }
            if (event.key !== 'Tab') return;
            const controls = [...(removalDialogRef.current?.querySelectorAll('button:not(:disabled)') || [])];
            if (!controls.length) return;
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault(); last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault(); first.focus();
            }
        }
        document.addEventListener('keydown', handleModalKeys);
        return () => {
            document.removeEventListener('keydown', handleModalKeys);
            document.body.style.overflow = previousOverflow;
            if (previousFocus?.isConnected) previousFocus.focus();
        };
    }, [removal]);


    async function fetchFeed() {
        const { data: result } = await api.get(`/api/forum/suggestions?${params.toString()}`);
        setData(result);
    }
    useEffect(() => {
        let active = true;
        setLoading(true);
        api.get(`/api/forum/suggestions?${params.toString()}`)
            .then(({ data: result }) => { if (active) setData(result); })
            .catch((e) => { if (active) setNotice(errorMessage(e)); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [params]);

    function update(name, value) {
        const next = new URLSearchParams(params);
        if (value) next.set(name, value); else next.delete(name);
        next.delete('page'); setParams(next);
    }
    async function publish(e) {
        e.preventDefault(); setBusy(true); setNotice('');
        try {
            await api.post('/api/forum/suggestions', form);
            setForm(empty); setNotice('¡Sugerencia publicada! Ahora la comunidad puede apoyarla.');
            if (params.toString()) setParams({}); else await fetchFeed();
        } catch (err) { setNotice(errorMessage(err)); }
        finally { setBusy(false); }
    }
    async function vote(item) {
        if (!user) return;
        try {
            const { data: result } = await api.post(`/api/forum/suggestions/${item._id}/vote`);
            setData((old) => ({
                ...old, items: old.items.map((p) => p._id === item._id
                    ? { ...p, voteCount: result.voteCount, voted: result.voted } : p)
            }));
        } catch (err) { setNotice(errorMessage(err)); }
    }
    async function toggleComments(item) {
        const id = item._id;
        if (!opened[id] && !comments[id]) {
            try { const { data: result } = await api.get(`/api/forum/suggestions/${id}/comments`); setComments((s) => ({ ...s, [id]: result })); }
            catch (err) { setNotice(errorMessage(err)); return; }
        }
        setOpened((s) => ({ ...s, [id]: !s[id] }));
    }
    async function sendComment(e, id) {
        e.preventDefault(); setBusy(true); setNotice('');
        try {
            await api.post(`/api/forum/suggestions/${id}/comments`, { content: drafts[id] || '' });
            const { data: result } = await api.get(`/api/forum/suggestions/${id}/comments`);
            setComments((s) => ({ ...s, [id]: result })); setDrafts((s) => ({ ...s, [id]: '' }));
        } catch (err) { setNotice(errorMessage(err)); }
        finally { setBusy(false); }
    }
    async function changeStatus(id, status) {
        try { await api.patch(`/api/forum/suggestions/${id}/status`, { status }); await fetchFeed(); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    function askRemoveSuggestion(item) {
        setRemovalError('');
        setRemoval({ kind: 'suggestion', suggestionId: item._id, title: item.gameTitle, preview: item.content });
    }
    function askRemoveComment(suggestionId, comment) {
        setRemovalError('');
        setRemoval({ kind: 'reply', suggestionId, commentId: comment._id, preview: comment.content });
    }
    async function confirmRemoval() {
        if (!removal || removing) return;
        setRemoving(true);
        setRemovalError('');
        try {
            if (removal.kind === 'suggestion') {
                await api.delete(`/api/forum/suggestions/${removal.suggestionId}`);
                await fetchFeed();
                setNotice('La sugerencia se retiró del foro.');
            } else {
                await api.delete(`/api/forum/comments/${removal.commentId}`);
                setComments((old) => ({
                    ...old,
                    [removal.suggestionId]: (old[removal.suggestionId] || [])
                        .filter((comment) => comment._id !== removal.commentId),
                }));
                setNotice('La respuesta se retiró del foro.');
            }
            setRemoval(null);
        } catch (err) {
            setRemovalError(errorMessage(err));
        } finally {
            setRemoving(false);
        }
    }

    // El modal se monta fuera del layout para evitar recortes y conserva el CORE activo.
    const activeCore = typeof document !== 'undefined'
        && document.querySelector('.aero-shell')?.getAttribute('data-core') === 'dark' ? 'dark' : 'day';

    return <section className="forum-page container section">
        <header className="forum-hero">
            <div><span className="eyebrow">STEAMTWO COMMUNITY HUB · AERO</span>
                <h1>¿Qué juego <em>falta acá?</em></h1>
                <p>Proponé ese videojuego que merece una ficha, explicá por qué y descubrí qué títulos quiere ver la comunidad.</p>
                <div className="forum-hero-pills"><span>✦ Propuestas de jugadores</span><span>◉ Votaciones</span><span>✓ Respuestas del staff</span></div>
            </div>
            <div className="forum-hero-orb" aria-hidden="true"><span>?</span></div>
        </header>

        {notice && <p role="status" className="notice">{notice}</p>}
        <div className="forum-layout">
            <div className="forum-feed">
                <div className="forum-toolbar panel">
                    <div><span className="eyebrow highlight">SOLICITUDES DE LA COMUNIDAD</span><h2>Juegos sugeridos <span className="forum-count">{data.total}</span></h2></div>
                    <form onSubmit={(e) => { e.preventDefault(); update('q', search.trim()); }} className="forum-search">
                        <input aria-label="Buscar videojuegos sugeridos" placeholder="Buscar juego o saga..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        <button className="btn btn-primary btn-small">Buscar</button>
                    </form>
                    <div className="forum-filters">
                        <label>Orden <select value={params.get('sort') || 'newest'} onChange={(e) => update('sort', e.target.value)}><option value="newest">Más recientes</option><option value="popular">Más apoyados</option></select></label>
                        <label>Estado <select value={params.get('status') || ''} onChange={(e) => update('status', e.target.value)}><option value="">Todos</option>{Object.entries(statusLabels).map(([key, value]) => <option value={key} key={key}>{value}</option>)}</select></label>
                    </div>
                </div>
                {loading && <p className="muted">Cargando propuestas...</p>}
                {!loading && !data.items.length && <div className="panel"><h3>No hay propuestas todavía</h3><p>¡Podés ser la primera persona en recomendar un videojuego!</p></div>}
                {data.items.map((item) => <article className="forum-post panel" key={item._id}>
                    <div className="forum-post-top">
                        <UserAvatar user={item.userId} size="md" />
                        <div className="forum-author"><strong>{item.userId?.profile?.displayName || item.userId?.username || 'Jugador'}</strong><span>Propuso el {formatDate(item.createdAt)}</span></div>
                        <span className={`forum-status status-${item.status}`}>{statusLabels[item.status] || item.status}</span>
                    </div>
                    <div className="forum-post-title"><div><span className="eyebrow highlight">JUEGO PROPUESTO</span><h3>{item.gameTitle}</h3></div>{item.saga && <span className="forum-saga">Saga: {item.saga}</span>}</div>
                    <p className="forum-post-body">{item.content}</p>
                    <div className="forum-post-actions">
                        {user ? <button className={`forum-vote ${item.voted ? 'selected' : ''}`} onClick={() => vote(item)} aria-pressed={Boolean(item.voted)}>▲ {item.voteCount || 0} · {item.voted ? 'Apoyado' : 'Me interesa'}</button> : <Link className="forum-vote" to="/login">▲ {item.voteCount || 0} · Ingresá para votar</Link>}
                        <button className="forum-reply-btn" onClick={() => toggleComments(item)} aria-expanded={Boolean(opened[item._id])}>◉ {opened[item._id] ? 'Ocultar respuestas' : 'Ver respuestas'}</button>
                        {(user?.role === 'admin' || String(user?.id) === String(item.userId?._id)) && <button className="forum-muted-action" onClick={() => askRemoveSuggestion(item)}>Retirar</button>}
                    </div>
                    {user?.role === 'admin' && <div className="forum-moderation"><label>Estado de la propuesta <select value={item.status} onChange={(e) => changeStatus(item._id, e.target.value)}>{Object.entries(statusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label></div>}
                    {opened[item._id] && <div className="forum-comments">
                        {(comments[item._id] || []).length === 0 ? <p className="muted">Todavía no hay respuestas.</p> : comments[item._id].map((c) => <div className="forum-comment" key={c._id}>
                            <UserAvatar user={c.userId} size="sm" /><div><div className="forum-comment-heading"><strong>{c.userId?.profile?.displayName || c.userId?.username || 'Jugador'}</strong><small>{formatDate(c.createdAt)}</small></div><p>{c.content}</p>{(user?.role === 'admin' || String(user?.id) === String(c.userId?._id)) && <button className="button-link danger-text" onClick={() => askRemoveComment(item._id, c)}>Retirar respuesta</button>}</div>
                        </div>)}
                        {user ? <form className="forum-comment-form" onSubmit={(e) => sendComment(e, item._id)}><input minLength={2} maxLength={900} placeholder="Dejá tu opinión sobre esta propuesta..." value={drafts[item._id] || ''} onChange={(e) => setDrafts((s) => ({ ...s, [item._id]: e.target.value }))} required /><button className="btn btn-primary btn-small" disabled={busy}>Responder</button></form> : <p><Link to="/login" className="text-link">Ingresá para responder</Link></p>}
                    </div>}
                </article>)}
                {data.pages > 1 && <div className="pagination"><button className="btn btn-outline" disabled={data.page <= 1} onClick={() => { const p = new URLSearchParams(params); p.set('page', String(data.page - 1)); setParams(p); }}>Anterior</button><span>{data.page} de {data.pages}</span><button className="btn btn-outline" disabled={data.page >= data.pages} onClick={() => { const p = new URLSearchParams(params); p.set('page', String(data.page + 1)); setParams(p); }}>Siguiente</button></div>}
            </div>
            <aside className="forum-sidebar">
                <div className="forum-create panel" id="nueva-propuesta"><span className="eyebrow highlight">NUEVA SOLICITUD</span><h2>Proponé un juego</h2>
                    {user ? <><div className="forum-identity"><UserAvatar user={user} size="sm" /><span>Publicás como <strong>{user.profile?.displayName || user.username}</strong></span></div>
                        <form onSubmit={publish}>
                            <label>¿Qué juego falta?<input value={form.gameTitle} required minLength={2} maxLength={100} placeholder="Ej.: Hollow Knight" onChange={(e) => setForm({ ...form, gameTitle: e.target.value })} /></label>
                            <label>Saga (opcional)<input value={form.saga} maxLength={80} placeholder="Ej.: Hollow Knight" onChange={(e) => setForm({ ...form, saga: e.target.value })} /></label>
                            <label>¿Por qué deberíamos agregarlo?<textarea rows={6} required minLength={20} maxLength={1200} value={form.content} placeholder="Contá qué tiene de especial, por qué te gustó o por qué lo recomendarías..." onChange={(e) => setForm({ ...form, content: e.target.value })} /></label>
                            <small className="muted">{form.content.length}/1200 caracteres</small><button className="btn btn-primary btn-full" disabled={busy}>Publicar sugerencia</button>
                        </form></> : <div className="forum-guest"><p>Necesitás una cuenta para proponer, votar y responder.</p><Link to="/login" className="btn btn-primary btn-full">Iniciar sesión</Link><Link to="/registro" className="btn btn-outline btn-full">Crear cuenta</Link></div>}
                </div>
                <div className="forum-rules panel"><span className="eyebrow highlight">CÓMO FUNCIONA</span><h3>Tu opinión suma</h3><p><strong>01.</strong> Proponés el videojuego que falta.</p><p><strong>02.</strong> Otros jugadores votan y debaten.</p><p><strong>03.</strong> Un administrador lo revisa y marca si se incorpora.</p><small>Pedí juegos de forma respetuosa, sin spam. La comunidad puede proponer, pero solo los administradores agregan juegos al catálogo.</small></div>
            </aside>
        </div>
        {removal && createPortal(
            <div
                className="av-forum-confirm-backdrop"
                data-core={activeCore}
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget && !removing) setRemoval(null);
                }}
            >
                <div
                    ref={removalDialogRef}
                    className="av-forum-confirm"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="av-forum-confirm-title"
                    aria-describedby="av-forum-confirm-description"
                >
                    <div className="av-forum-confirm-heading">
                        <span className="av-forum-confirm-symbol" aria-hidden="true">!</span>
                        <div>
                            <span className="av-forum-confirm-eyebrow">AQUAVERSE · CONFIRMACIÓN</span>
                            <h2 id="av-forum-confirm-title">
                                {removal.kind === 'suggestion' ? '¿Retirar sugerencia?' : '¿Retirar respuesta?'}
                            </h2>
                        </div>
                        <button
                            type="button"
                            className="av-forum-confirm-close"
                            aria-label="Cerrar confirmación"
                            onClick={() => setRemoval(null)}
                            disabled={removing}
                        >×</button>
                    </div>
                    <p id="av-forum-confirm-description" className="av-forum-confirm-description">
                        {removal.kind === 'suggestion'
                            ? 'Esta propuesta dejará de aparecer en el foro.'
                            : 'Esta respuesta dejará de aparecer en la conversación.'}
                        {' '}Podés cancelar si no querés retirarla.
                    </p>
                    <div className="av-forum-confirm-preview">
                        {removal.kind === 'suggestion' && <strong>{removal.title}</strong>}
                        <p>{removal.preview}</p>
                    </div>
                    {removalError && <p className="av-forum-confirm-error" role="alert">{removalError}</p>}
                    <div className="av-forum-confirm-actions">
                        <button
                            ref={cancelRemovalRef}
                            type="button"
                            className="av-forum-confirm-cancel"
                            onClick={() => setRemoval(null)}
                            disabled={removing}
                        >Cancelar</button>
                        <button
                            type="button"
                            className="av-forum-confirm-remove"
                            onClick={confirmRemoval}
                            disabled={removing}
                        >{removing ? 'Retirando…' : removal.kind === 'suggestion' ? 'Retirar sugerencia' : 'Retirar respuesta'}</button>
                    </div>
                </div>
            </div>,
            document.body,
        )}
    </section>;
}