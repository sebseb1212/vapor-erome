import { useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../../services/api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import GameArtwork from '../../components/GameArtwork.jsx';
import UserAvatar from '../../components/UserAvatar.jsx';
import { filenameForGame, focal } from '../../lib/gameImages.js';
import '../../styles/admin-action-modal.css';

const blankGame = { title: '', description: '', mainReview: '', coverFile: '', coverFocusX: 50, coverFocusY: 50, developer: '', publisher: '', releaseDate: '', genres: '', platforms: '', saga: 'Sin saga', sagaOrder: 0 };
const tabs = [['dashboard', 'Resumen'], ['games', 'Videojuegos'], ['tags', 'Etiquetas'], ['users', 'Usuarios'], ['reports', 'Denuncias']];


/**
 * Una confirmación única para las acciones sensibles del panel.
 * Se renderiza dentro de .aero-shell para heredar el CORE actual.
 */
function AdminActionModal({ details, busy, error, onCancel, onConfirm }) {
    const dialogRef = useRef(null);
    const cancelRef = useRef(null);
    const busyRef = useRef(busy);
    const onCancelRef = useRef(onCancel);
    busyRef.current = busy;
    onCancelRef.current = onCancel;

    useEffect(() => {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        cancelRef.current?.focus();

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                if (!busyRef.current) {
                    event.preventDefault();
                    onCancelRef.current();
                }
                return;
            }
            if (event.key !== 'Tab') return;
            const focusable = Array.from(dialogRef.current?.querySelectorAll(
                'button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
            ) || []).filter((element) => element.getClientRects().length > 0);
            if (!focusable.length) {
                event.preventDefault();
                dialogRef.current?.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = previousOverflow;
            previousFocus?.focus?.();
        };
    }, []);

    return (
        <div
            className="admin-confirm-backdrop"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) onCancel();
            }}
        >
            <div
                ref={dialogRef}
                className="admin-confirm-dialog"
                data-tone={details.tone}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="admin-confirm-heading"
                aria-describedby="admin-confirm-description"
                tabIndex={-1}
            >
                <div className="admin-confirm-topline" aria-hidden="true" />
                <div className="admin-confirm-heading-row">
                    <span className="admin-confirm-symbol" aria-hidden="true">{details.icon}</span>
                    <div>
                        <span className="admin-confirm-eyebrow">AQUAVERSE · PANEL ADMINISTRATIVO</span>
                        <h2 id="admin-confirm-heading">{details.title}</h2>
                    </div>
                </div>
                <p id="admin-confirm-description" className="admin-confirm-description">{details.description}</p>
                {details.subject && <div className="admin-confirm-subject">{details.subject}</div>}
                {details.note && <p className="admin-confirm-note">{details.note}</p>}
                {error && <p className="admin-confirm-error" role="alert">{error}</p>}
                <div className="admin-confirm-actions">
                    <button type="button" ref={cancelRef} className="admin-confirm-button admin-confirm-cancel" disabled={busy} onClick={onCancel}>
                        Cancelar
                    </button>
                    <button type="button" className="admin-confirm-button admin-confirm-accept" disabled={busy} onClick={onConfirm}>
                        {busy ? 'Procesando…' : details.confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

function confirmationDetails(pending) {
    if (pending.type === 'user-status') {
        const reactivate = pending.status === 'active';
        return {
            tone: reactivate ? 'success' : 'danger',
            icon: reactivate ? '✓' : '!',
            title: reactivate ? '¿Reactivar esta cuenta?' : '¿Desactivar esta cuenta?',
            description: reactivate
                ? 'La cuenta recuperará el acceso a AquaVerse según sus permisos actuales.'
                : 'La cuenta perderá el acceso mientras permanezca desactivada. Sus publicaciones no se eliminarán.',
            subject: pending.username,
            note: 'Esta acción se puede revertir desde Usuarios.',
            confirmLabel: reactivate ? 'Reactivar usuario' : 'Desactivar usuario',
        };
    }
    const decisions = {
        hide: {
            tone: 'danger', icon: '!',
            title: '¿Ocultar el contenido denunciado?',
            description: 'La reseña o el comentario dejará de estar visible para la comunidad y la denuncia se marcará como resuelta.',
            confirmLabel: 'Ocultar contenido',
        },
        restore: {
            tone: 'success', icon: '✓',
            title: '¿Restaurar el contenido denunciado?',
            description: 'La publicación volverá a mostrarse a la comunidad y la denuncia se marcará como resuelta.',
            confirmLabel: 'Restaurar contenido',
        },
        dismiss: {
            tone: 'neutral', icon: 'i',
            title: '¿Descartar esta denuncia?',
            description: 'La denuncia se cerrará sin cambiar la visibilidad actual de la publicación.',
            confirmLabel: 'Descartar denuncia',
        },
    };
    return {
        ...decisions[pending.decision],
        subject: `Motivo: ${pending.reason || 'Sin motivo especificado'}`,
        note: `Contenido denunciado: ${pending.targetType === 'review' ? 'Reseña' : 'Comentario'}.`,
    };
}

export default function Admin() {
    const { user: currentUser } = useAuth();
    const [userQuery, setUserQuery] = useState('');
    const [tab, setTab] = useState('dashboard');
    const [stats, setStats] = useState({});
    const [games, setGames] = useState([]);
    const [tags, setTags] = useState([]);
    const [users, setUsers] = useState([]);
    const [reports, setReports] = useState([]);
    const [form, setForm] = useState(blankGame);
    const [editing, setEditing] = useState(null);
    const [tagName, setTagName] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const [pendingConfirmation, setPendingConfirmation] = useState(null);
    const [confirmationError, setConfirmationError] = useState('');
    async function reload() {
        const [d, g, t, u, r] = await Promise.all([
            api.get('/api/admin/dashboard'), api.get('/api/admin/games'), api.get('/api/admin/tags'),
            api.get('/api/admin/users'), api.get('/api/admin/reports'),
        ]);
        setStats(d.data); setGames(g.data); setTags(t.data); setUsers(u.data); setReports(r.data);
    }
    useEffect(() => { reload().catch((err) => setNotice(errorMessage(err))); }, []);
    async function action(fn) {
        setBusy(true); setNotice('');
        try { await fn(); await reload(); setNotice('Cambios guardados correctamente.'); }
        catch (err) { setNotice(errorMessage(err)); }
        finally { setBusy(false); }
    }
    function editGame(game) {
        setEditing(game._id);
        setForm({
            title: game.title, description: game.description, mainReview: game.mainReview || '', coverFile: game.coverFile || '',
            coverFocusX: focal(game.coverFocusX), coverFocusY: focal(game.coverFocusY),
            developer: game.developer || '', publisher: game.publisher || '',
            releaseDate: game.releaseDate?.slice(0, 10) || '',
            genres: game.genres?.join(', ') || '', platforms: game.platforms?.join(', ') || '',
            saga: game.saga || 'Sin saga', sagaOrder: game.sagaOrder || 0
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    function submitGame(e) {
        e.preventDefault();
        const body = {
            ...form,
            genres: form.genres.split(',').map((v) => v.trim()).filter(Boolean),
            platforms: form.platforms.split(',').map((v) => v.trim()).filter(Boolean)
        };
        action(async () => {
            if (editing) await api.put(`/api/games/${editing}`, body);
            else await api.post('/api/games', body);
            setForm(blankGame); setEditing(null);
        });
    }
    async function disableGame(game) {
        if (!confirm(`¿Desactivar ${game.title}? No aparecerá en el catálogo.`)) return;
        action(() => api.delete(`/api/games/${game._id}`));
    }
    function createTag(e) {
        e.preventDefault();
        action(async () => { await api.post('/api/tags', { name: tagName }); setTagName(''); });
    }
    function renameTag(tag) {
        const name = prompt('Nuevo nombre de la etiqueta:', tag.name);
        if (name !== null) action(() => api.put(`/api/tags/${tag._id}`, { name }));
    }
    function toggleTag(tag) {
        action(() => api.put(`/api/tags/${tag._id}`, { status: tag.status === 'active' ? 'disabled' : 'active' }));
    }
    function toggleUser(user, field, value) {
        if (field === 'status') {
            setConfirmationError('');
            setPendingConfirmation({
                type: 'user-status', userId: user._id, username: user.username, status: value,
            });
            return;
        }
        // Se conserva el comportamiento anterior de asignación de roles.
        const description = value === 'admin' ? 'dar permisos de administrador' : 'quitar permisos de administrador';
        if (!confirm(`¿Querés ${description} a ${user.username}?`)) return;
        action(() => api.patch(`/api/admin/users/${user._id}`, { [field]: value }));
    }
    function resolveReport(report, decision) {
        setConfirmationError('');
        setPendingConfirmation({
            type: 'report', reportId: report._id, decision,
            reason: report.reason, targetType: report.targetType,
        });
    }
    async function confirmAdminAction() {
        if (!pendingConfirmation || busy) return;
        setBusy(true);
        setConfirmationError('');
        setNotice('');
        try {
            if (pendingConfirmation.type === 'user-status') {
                await api.patch(`/api/admin/users/${pendingConfirmation.userId}`, { status: pendingConfirmation.status });
            } else {
                await api.patch(`/api/admin/reports/${pendingConfirmation.reportId}`, { decision: pendingConfirmation.decision });
            }
            await reload();
            setPendingConfirmation(null);
            setNotice('Cambios guardados correctamente.');
        } catch (err) {
            setConfirmationError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }
    return <section className="container section page-intro admin-page">
        <span className="eyebrow highlight">GESTIÓN DE LA COMUNIDAD</span><h1>Panel administrativo</h1>
        <p className="lead">Administrá videojuegos, etiquetas, usuarios y contenido denunciado.</p>
        <div className="tab-bar">{tabs.map(([key, label]) => <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>)}</div>
        {notice && <p className="notice">{notice}</p>}
        {tab === 'dashboard' && <><div className="stats-grid">{[
            ['games', 'Videojuegos activos'], ['users', 'Usuarios'], ['reviews', 'Reseñas visibles'],
            ['comments', 'Comentarios'], ['reports', 'Denuncias pendientes'],
        ].map(([key, label]) => <div className="panel stat-card" key={key}><span className="eyebrow">{label}</span><strong>{stats[key] ?? '—'}</strong></div>)}</div>
            <div className="panel"><h2>Bienvenido al panel</h2><p className="muted">Elegí una sección para gestionar el contenido. Las acciones se validan en el backend y solo están disponibles para administradores.</p></div></>}
        {tab === 'games' && <><div className="panel"><h2>{editing ? 'Editar videojuego' : 'Agregar videojuego'}</h2>
            <form onSubmit={submitGame} className="admin-form">
                <label>Título<input required maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
                <div className="full-field admin-local-image">
                    <div><span className="eyebrow highlight">IMAGEN LOCAL · SIN STEAM</span><h3>Portada del videojuego</h3>
                        <p>Guardá la imagen en <code>public/assets/games/</code>. Nombre requerido: <strong>{form.coverFile || filenameForGame(form.title)}</strong>.</p>
                        <p className="muted">Admite .jpg, .png, .webp o .avif. Si no existe, se muestra un fondo alternativo sin enlaces externos.</p></div>
                    <label>Nombre exacto de archivo (opcional si usás el nombre automático)<input value={form.coverFile} maxLength={120} placeholder={filenameForGame(form.title)} onChange={(e) => setForm({ ...form, coverFile: e.target.value.toLowerCase().trim() })} /></label>
                    <div className="focus-picker">
                        <div className="focus-preview" role="img" aria-label="Vista previa de portada; hacé clic en el punto que querés centrar" title="Hacé clic en el punto importante de la imagen" onClick={(e) => {
                            const box = e.currentTarget.getBoundingClientRect();
                            setForm((previous) => ({
                                ...previous,
                                coverFocusX: Math.round((e.clientX - box.left) / box.width * 100),
                                coverFocusY: Math.round((e.clientY - box.top) / box.height * 100),
                            }));
                        }}>
                            <GameArtwork game={{ ...form, title: form.title || 'Juego' }} />
                            <span className="focus-reticle" style={{ left: `${focal(form.coverFocusX)}%`, top: `${focal(form.coverFocusY)}%` }} aria-hidden="true">+</span>
                        </div>
                        <div className="focus-sliders"><p><strong>Elegí el encuadre.</strong> Tocá la imagen o mové los controles. El punto indicado queda centrado en el recorte.</p>
                            <label>Horizontal: {form.coverFocusX}%<input type="range" min="0" max="100" value={form.coverFocusX} onChange={(e) => setForm({ ...form, coverFocusX: Number(e.target.value) })} /></label>
                            <label>Vertical: {form.coverFocusY}%<input type="range" min="0" max="100" value={form.coverFocusY} onChange={(e) => setForm({ ...form, coverFocusY: Number(e.target.value) })} /></label>
                            <button type="button" className="btn btn-ghost btn-small" onClick={() => setForm({ ...form, coverFocusX: 50, coverFocusY: 50 })}>Volver al centro</button>
                        </div>
                    </div>
                </div>
                <label>Desarrollador<input value={form.developer} onChange={(e) => setForm({ ...form, developer: e.target.value })} /></label>
                <label>Distribuidora<input value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} /></label>
                <label>Fecha de lanzamiento<input type="date" value={form.releaseDate} onChange={(e) => setForm({ ...form, releaseDate: e.target.value })} /></label>
                <label>Géneros (separados por coma)<input value={form.genres} onChange={(e) => setForm({ ...form, genres: e.target.value })} placeholder="RPG, Acción" /></label>
                <label>Saga<input maxLength={80} value={form.saga} onChange={(e) => setForm({ ...form, saga: e.target.value })} placeholder="Uncharted, Devil May Cry o Sin saga" /></label>
                <label>Orden en la saga<input type="number" min="0" max="99" value={form.sagaOrder} onChange={(e) => setForm({ ...form, sagaOrder: Number(e.target.value) })} /></label>
                <label>Plataformas (separadas por coma)<input value={form.platforms} onChange={(e) => setForm({ ...form, platforms: e.target.value })} placeholder="PC, PlayStation" /></label>
                <label className="full-field">Descripción breve (de qué trata el juego)<textarea rows={3} maxLength={3000} required placeholder="Explicá de qué trata el videojuego sin dar tu opinión personal." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
                <label className="full-field">Reseña principal (tu opinión personal)<textarea rows={9} minLength={editing ? undefined : 30} maxLength={6000} required={!editing} placeholder="Escribí acá qué te pareció el juego, qué te gustó, qué mejorarías y por qué lo recomendás o no." value={form.mainReview} onChange={(e) => setForm({ ...form, mainReview: e.target.value })} /><small className="muted">{form.mainReview.length}/6000 caracteres. Esta reseña aparecerá destacada en la ficha del videojuego.</small></label>
                <div className="form-buttons"><button className="btn btn-primary" disabled={busy}>{editing ? 'Guardar cambios' : 'Crear videojuego'}</button>
                    {editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(null); setForm(blankGame); }}>Cancelar</button>}</div>
            </form></div>
            <div className="panel"><h2>Videojuegos cargados</h2><div className="admin-list">{games.map((g) => <div className="admin-list-row" key={g._id}><div><strong>{g.title}</strong><small>{g.status} · {g.mainReview?.trim() ? 'Con reseña principal' : 'Sin reseña principal'}</small></div><div className="row-actions"><button className="btn btn-ghost btn-small" onClick={() => editGame(g)}>Editar</button>{g.status === 'active' && <button className="btn btn-danger btn-small" onClick={() => disableGame(g)}>Desactivar</button>}</div></div>)}</div></div>
        </>}
        {tab === 'tags' && <div className="panel"><h2>Etiquetas reutilizables</h2><form onSubmit={createTag} className="inline-form"><input required minLength={2} maxLength={50} placeholder="Nombre de la etiqueta" value={tagName} onChange={(e) => setTagName(e.target.value)} /><button className="btn btn-primary" disabled={busy}>Agregar etiqueta</button></form>
            <div className="admin-list">{tags.map((t) => <div className="admin-list-row" key={t._id}><div><strong>{t.name}</strong><small>{t.status}</small></div><div className="row-actions"><button className="btn btn-ghost btn-small" onClick={() => renameTag(t)}>Renombrar</button><button className="btn btn-outline btn-small" onClick={() => toggleTag(t)}>{t.status === 'active' ? 'Desactivar' : 'Activar'}</button></div></div>)}</div></div>}
        {tab === 'users' && <div className="panel user-management">
            <div className="section-heading"><div>
                <span className="eyebrow highlight">PERMISOS Y SEGURIDAD</span>
                <h2>Administrar usuarios</h2>
                <p>Las cuentas nuevas son usuarios comunes. Solo el administrador principal puede otorgar o retirar permisos de administrador.</p>
            </div><span className="role-chip owner-chip">{currentUser?.isOwner ? '★ Cuenta principal' : 'Administrador'}</span></div>
            <label className="user-search">Buscar por usuario o correo
                <input type="search" placeholder="Buscar una cuenta…" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} />
            </label>
            {!currentUser?.isOwner && <p className="notice">Podés gestionar usuarios comunes, pero solo la cuenta principal puede cambiar roles o administrar otros administradores.</p>}
            <div className="admin-list">{users.filter((u) => `${u.username} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())).map((u) => {
                const isOwner = Boolean(u.isOwner);
                const canChangeRole = Boolean(currentUser?.isOwner) && !isOwner && u.status === 'active';
                const canChangeStatus = !isOwner && (currentUser?.isOwner || u.role !== 'admin');
                return <div className="admin-list-row user-list-row" key={u._id}>
                    <div className="user-summary"><UserAvatar user={u} size="md" /><div>
                        <strong>{u.username}</strong>
                        <small>{u.email}</small>
                        <div className="user-role-tags"><span className={`role-chip ${isOwner ? 'owner-chip' : u.role === 'admin' ? 'admin-chip' : ''}`}>{isOwner ? '★ Principal' : u.role === 'admin' ? 'Administrador' : 'Usuario'}</span>
                            <span className={`role-chip ${u.status === 'disabled' ? 'disabled-chip' : 'active-chip'}`}>{u.status === 'active' ? 'Activo' : 'Desactivado'}</span></div>
                    </div></div>
                    <div className="row-actions">
                        {!isOwner && currentUser?.isOwner && <button type="button" disabled={busy || !canChangeRole} className="btn btn-outline btn-small" onClick={() => toggleUser(u, 'role', u.role === 'admin' ? 'user' : 'admin')}>{u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}</button>}
                        {!isOwner && <button type="button" disabled={busy || !canChangeStatus} className={`btn btn-small ${u.status === 'active' ? 'btn-danger' : 'btn-ghost'}`} onClick={() => toggleUser(u, 'status', u.status === 'active' ? 'disabled' : 'active')}>{u.status === 'active' ? 'Desactivar' : 'Reactivar'}</button>}
                        {isOwner && <span className="owner-lock">🔒 Cuenta protegida</span>}
                    </div>
                </div>;
            })}</div>
            {!users.some((u) => `${u.username} ${u.email}`.toLowerCase().includes(userQuery.trim().toLowerCase())) && <p className="muted">No hay usuarios que coincidan con la búsqueda.</p>}
        </div>}
        {tab === 'reports' && <div className="panel"><h2>Denuncias de contenido</h2><div className="admin-list">{reports.length ? reports.map((r) => <div className="admin-list-row" key={r._id}><div><strong>{r.targetType === 'review' ? 'Reseña' : 'Comentario'} · {r.status}</strong><small>Por {r.reporterId?.username || 'Usuario'}: {r.reason}</small></div>{r.status === 'pending' && <div className="row-actions"><button className="btn btn-danger btn-small" disabled={busy} onClick={() => resolveReport(r, 'hide')}>Ocultar</button><button className="btn btn-ghost btn-small" disabled={busy} onClick={() => resolveReport(r, 'restore')}>Restaurar</button><button className="btn btn-outline btn-small" disabled={busy} onClick={() => resolveReport(r, 'dismiss')}>Descartar</button></div>}</div>) : <p className="muted">No hay denuncias registradas.</p>}</div></div>}
        {pendingConfirmation && <AdminActionModal
            details={confirmationDetails(pendingConfirmation)}
            busy={busy}
            error={confirmationError}
            onCancel={() => { if (!busy) { setPendingConfirmation(null); setConfirmationError(''); } }}
            onConfirm={confirmAdminAction}
        />}
    </section>;
}