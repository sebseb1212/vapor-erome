import { useState } from 'react';
import api, { errorMessage } from '../services/api.js';
import { useAuth } from '../pages/auth/AuthContext.jsx';
import UserAvatar from './UserAvatar.jsx';

export default function ReviewItem({ review, onEdit, onDelete }) {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [comments, setComments] = useState([]);
    const [comment, setComment] = useState('');
    const [spoilersVisible, setSpoilersVisible] = useState(false);
    const [notice, setNotice] = useState('');
    const mine = user && String(user.id) === String(review.userId?._id || review.userId);
    async function toggleComments() {
        if (!open) {
            try { const { data } = await api.get(`/api/reviews/${review._id}/comments`); setComments(data); }
            catch (err) { setNotice(errorMessage(err)); }
        }
        setOpen(!open);
    }
    async function sendComment(e) {
        e.preventDefault();
        try {
            await api.post(`/api/reviews/${review._id}/comments`, { content: comment });
            const { data } = await api.get(`/api/reviews/${review._id}/comments`);
            setComments(data); setComment(''); setNotice('Comentario publicado.');
        } catch (err) { setNotice(errorMessage(err)); }
    }
    async function vote(voteType) {
        try { await api.post(`/api/reviews/${review._id}/vote`, { voteType }); setNotice('Tu voto se guardó.'); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    async function report() {
        const reason = prompt('Motivo de la denuncia (mínimo 10 caracteres):');
        if (reason === null) return;
        try { await api.post('/api/reports', { targetType: 'review', targetId: review._id, reason }); setNotice('Denuncia enviada.'); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    async function reportComment(id) {
        const reason = prompt('Motivo de la denuncia del comentario (mínimo 10 caracteres):');
        if (reason === null) return;
        try { await api.post('/api/reports', { targetType: 'comment', targetId: id, reason }); setNotice('Denuncia de comentario enviada.'); }
        catch (err) { setNotice(errorMessage(err)); }
    }
    const username = review.userId?.profile?.displayName || review.userId?.username || 'Usuario';
    return <article className="review-card">
        <div className="review-top"><UserAvatar user={review.userId} size="sm" />
            <div className="review-author"><strong>{username}</strong><small>{new Date(review.createdAt).toLocaleDateString('es-AR')}</small></div>
            <span className={`sentiment ${review.sentiment}`}>{review.sentiment === 'liked' ? '♥ Me gustó' : '✕ No me gustó'}</span>
            {review.score != null && <strong className="review-score">★ {review.score}/10</strong>}
        </div>
        {review.containsSpoiler && !spoilersVisible ? <button className="spoiler-button" onClick={() => setSpoilersVisible(true)}>⚠ Esta reseña contiene spoilers · Mostrar contenido</button> : <p className="review-content">{review.content}</p>}
        <div className="tag-list">{review.tags?.map((t) => <span className="tag" key={t._id || t}>{t.name || t}</span>)}</div>
        <div className="review-actions">
            <button onClick={toggleComments}>Comentarios</button>
            {user && <><button onClick={() => vote('useful')}>👍 Útil</button><button onClick={() => vote('not_useful')}>👎 No útil</button><button onClick={report}>Denunciar</button></>}
            {mine && onEdit && <button onClick={() => onEdit(review)}>Editar</button>}
            {(mine || user?.role === 'admin') && onDelete && <button className="danger-text" onClick={() => onDelete(review)}>Eliminar</button>}
        </div>
        {notice && <p className="inline-message">{notice}</p>}
        {open && <div className="comments-area">
            {comments.length ? comments.map((item) => <div className="comment" key={item._id}><div className="forum-comment-heading"><UserAvatar user={item.userId} size="xs" /><strong>{item.userId?.username || 'Usuario'}</strong></div><span>{item.content}</span>{user && <button className="button-link" onClick={() => reportComment(item._id)}>Denunciar comentario</button>}</div>) : <p className="muted">Todavía no hay comentarios.</p>}
            {user ? <form className="comment-form" onSubmit={sendComment}><input value={comment} onChange={(e) => setComment(e.target.value)} minLength={2} maxLength={1000} placeholder="Escribí un comentario..." required /><button className="btn btn-primary btn-small">Comentar</button></form> : <p className="muted">Ingresá a tu cuenta para comentar.</p>}
        </div>}
    </article>;
}