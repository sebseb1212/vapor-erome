import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import api, { errorMessage } from '../services/api.js';
import { useAuth } from '../pages/auth/AuthContext.jsx';
import UserAvatar from './UserAvatar.jsx';
import '../styles/report-modal.css';

export default function ReviewItem({ review, onEdit, onDelete }) {
    const { user } = useAuth();
    const [open, setOpen] = useState(false);
    const [comments, setComments] = useState([]);
    const [comment, setComment] = useState('');
    const [spoilersVisible, setSpoilersVisible] = useState(false);
    const [notice, setNotice] = useState('');
    const [reportTarget, setReportTarget] = useState(null);
    const [reportReason, setReportReason] = useState('');
    const [reportError, setReportError] = useState('');
    const [sendingReport, setSendingReport] = useState(false);
    const reportTitleId = useId();
    const reportHelpId = useId();

    // El modal se cierra con Esc y bloquea el scroll mientras está abierto.
    useEffect(() => {
        if (!reportTarget) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const handleKeyDown = (event) => {
            if (event.key === 'Escape' && !sendingReport) setReportTarget(null);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [reportTarget, sendingReport]);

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
    function openReport(targetType, targetId) {
        setReportTarget({ targetType, targetId });
        setReportReason('');
        setReportError('');
    }

    function closeReport() {
        if (!sendingReport) {
            setReportTarget(null);
            setReportReason('');
            setReportError('');
        }
    }

    async function sendReport(event) {
        event.preventDefault();
        if (!reportTarget || sendingReport) return;

        const reason = reportReason.trim();
        if (reason.length < 10 || reason.length > 500) {
            setReportError('Escribí un motivo de entre 10 y 500 caracteres.');
            return;
        }

        setSendingReport(true);
        setReportError('');
        try {
            await api.post('/api/reports', {
                targetType: reportTarget.targetType,
                targetId: reportTarget.targetId,
                reason,
            });
            setNotice(reportTarget.targetType === 'comment'
                ? 'Denuncia de comentario enviada.'
                : 'Denuncia enviada.');
            setReportTarget(null);
            setReportReason('');
        } catch (err) {
            setReportError(errorMessage(err));
        } finally {
            setSendingReport(false);
        }
    }
    const username = review.userId?.profile?.displayName || review.userId?.username || 'Usuario';
    return <><article className="review-card">
        <div className="review-top"><UserAvatar user={review.userId} size="sm" />
            <div className="review-author"><strong>{username}</strong><small>{new Date(review.createdAt).toLocaleDateString('es-AR')}</small></div>
            <span className={`sentiment ${review.sentiment}`}>{review.sentiment === 'liked' ? '♥ Me gustó' : '✕ No me gustó'}</span>
            {review.score != null && <strong className="review-score">★ {review.score}/10</strong>}
        </div>
        {review.containsSpoiler && !spoilersVisible ? <button className="spoiler-button" onClick={() => setSpoilersVisible(true)}>⚠ Esta reseña contiene spoilers · Mostrar contenido</button> : <p className="review-content">{review.content}</p>}
        <div className="tag-list">{review.tags?.map((t) => <span className="tag" key={t._id || t}>{t.name || t}</span>)}</div>
        <div className="review-actions">
            <button onClick={toggleComments}>Comentarios</button>
            {user && <><button onClick={() => vote('useful')}>👍 Útil</button><button onClick={() => vote('not_useful')}>👎 No útil</button><button onClick={() => openReport('review', review._id)}>Denunciar</button></>}
            {mine && onEdit && <button onClick={() => onEdit(review)}>Editar</button>}
            {(mine || user?.role === 'admin') && onDelete && <button className="danger-text" onClick={() => onDelete(review)}>Eliminar</button>}
        </div>
        {notice && <p className="inline-message">{notice}</p>}
        {open && <div className="comments-area">
            {comments.length ? comments.map((item) => <div className="comment" key={item._id}><div className="forum-comment-heading"><UserAvatar user={item.userId} size="xs" /><strong>{item.userId?.username || 'Usuario'}</strong></div><span>{item.content}</span>{user && <button className="button-link" onClick={() => openReport('comment', item._id)}>Denunciar comentario</button>}</div>) : <p className="muted">Todavía no hay comentarios.</p>}
            {user ? <form className="comment-form" onSubmit={sendComment}><input value={comment} onChange={(e) => setComment(e.target.value)} minLength={2} maxLength={1000} placeholder="Escribí un comentario..." required /><button className="btn btn-primary btn-small">Comentar</button></form> : <p className="muted">Ingresá a tu cuenta para comentar.</p>}
        </div>}
    </article>
        {reportTarget && createPortal(
            <div
                className="aqua-report-backdrop"
                role="presentation"
                onMouseDown={(event) => {
                    if (event.target === event.currentTarget) closeReport();
                }}
            >
                <section
                    className="aqua-report-dialog"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={reportTitleId}
                    aria-describedby={reportHelpId}
                >
                    <div className="aqua-report-header">
                        <div className="aqua-report-emblem" aria-hidden="true">!</div>
                        <div>
                            <span className="aqua-report-eyebrow">MODERACIÓN · AQUAVERSE</span>
                            <h2 id={reportTitleId}>Denunciar {reportTarget.targetType === 'comment' ? 'comentario' : 'reseña'}</h2>
                        </div>
                        <button
                            type="button"
                            className="aqua-report-close"
                            aria-label="Cerrar denuncia"
                            onClick={closeReport}
                            disabled={sendingReport}
                        >×</button>
                    </div>
                    <form onSubmit={sendReport}>
                        <p className="aqua-report-description" id={reportHelpId}>
                            Contanos qué sucede con esta publicación. Un administrador revisará tu denuncia.
                        </p>
                        <label className="aqua-report-label" htmlFor={`reason-${reportTitleId}`}>
                            Motivo de la denuncia
                        </label>
                        <textarea
                            id={`reason-${reportTitleId}`}
                            className="aqua-report-field"
                            value={reportReason}
                            onChange={(event) => {
                                setReportReason(event.target.value);
                                if (reportError) setReportError('');
                            }}
                            placeholder="Explicá qué problema encontraste..."
                            minLength={10}
                            maxLength={500}
                            rows={4}
                            required
                            autoFocus
                            disabled={sendingReport}
                        />
                        <div className="aqua-report-field-footer">
                            <span>Entre 10 y 500 caracteres</span>
                            <span>{reportReason.length}/500</span>
                        </div>
                        {reportError && <p className="aqua-report-error" role="alert">{reportError}</p>}
                        <div className="aqua-report-actions">
                            <button
                                type="button"
                                className="aqua-report-cancel"
                                onClick={closeReport}
                                disabled={sendingReport}
                            >Cancelar</button>
                            <button
                                type="submit"
                                className="aqua-report-submit"
                                disabled={sendingReport || reportReason.trim().length < 10}
                            >{sendingReport ? 'Enviando...' : 'Enviar denuncia'}</button>
                        </div>
                    </form>
                </section>
            </div>,
            document.querySelector('.aero-shell') || document.body
        )}
    </>;