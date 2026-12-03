import Review from '../models/Review.js';
import Game from '../models/Game.js';
import Comment from '../models/Comment.js';
import Favorite from '../models/Favorite.js';
import ReviewVote from '../models/ReviewVote.js';
import Report from '../models/Report.js';
import { isId } from '../middlewares/errors.js';

export async function listComments(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const review = await Review.findOne({ _id: req.params.id, status: 'visible' });
    if (!review) return res.status(404).json({ message: 'Reseña no encontrada.' });
    const items = await Comment.find({ reviewId: review._id, status: 'visible' }).sort({ createdAt: 1 })
        .limit(100).populate('userId', 'username profile.avatarData profile.avatarVariant').lean();
    res.json(items);
}
export async function addComment(req, res) {
    const { id } = req.params;
    const content = req.body?.content;
    if (!isId(id) || typeof content !== 'string' || content.trim().length < 2 || content.length > 1000) {
        return res.status(400).json({ message: 'Comentario inválido (2 a 1000 caracteres).' });
    }
    if (!await Review.exists({ _id: id, status: 'visible' })) return res.status(404).json({ message: 'Reseña no encontrada.' });
    res.status(201).json(await Comment.create({ reviewId: id, userId: req.user._id, content: content.trim() }));
}
export async function deleteComment(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID de comentario inválido.' });

    const comment = await Comment.findById(req.params.id);
    if (!comment || comment.status !== 'visible') {
        return res.status(404).json({ message: 'Comentario no encontrado.' });
    }
    const isAuthor = String(comment.userId) === String(req.user._id);
    if (!isAuthor && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'No podés eliminar este comentario.' });
    }

    // Se oculta en lugar de borrarse físicamente: se conserva el historial.
    comment.status = 'hidden';
    await comment.save();
    return res.json({ message: 'Comentario eliminado.' });
}

export async function voteReview(req, res) {
    const { id } = req.params;
    const { voteType } = req.body || {};
    if (!isId(id) || !['useful', 'not_useful', null].includes(voteType)) return res.status(400).json({ message: 'Voto inválido.' });
    if (!await Review.exists({ _id: id, status: 'visible' })) return res.status(404).json({ message: 'Reseña inexistente.' });
    if (voteType === null) {
        await ReviewVote.deleteOne({ reviewId: id, userId: req.user._id });
        return res.json({ message: 'Voto eliminado.' });
    }
    await ReviewVote.findOneAndUpdate({ reviewId: id, userId: req.user._id }, { voteType }, { upsert: true, runValidators: true });
    res.json({ message: 'Voto registrado.' });
}
export async function myFavorites(req, res) {
    const favorites = await Favorite.find({ userId: req.user._id }).sort({ createdAt: -1 })
        .populate('gameId').lean();
    res.json(favorites.map((f) => f.gameId).filter((g) => g?.status === 'active'));
}
export async function addFavorite(req, res) {
    const id = req.params.gameId;
    if (!isId(id) || !await Game.exists({ _id: id, status: 'active' })) {
        return res.status(404).json({ message: 'Juego inexistente.' });
    }
    await Favorite.updateOne({ userId: req.user._id, gameId: id }, { $setOnInsert: { userId: req.user._id, gameId: id } }, { upsert: true });
    res.status(201).json({ message: 'Agregado a favoritos.' });
}
export async function removeFavorite(req, res) {
    if (!isId(req.params.gameId)) return res.status(400).json({ message: 'ID inválido.' });
    await Favorite.deleteOne({ userId: req.user._id, gameId: req.params.gameId });
    res.json({ message: 'Eliminado de favoritos.' });
}
export async function myReviews(req, res) {
    const items = await Review.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(100)
        .populate('gameId', 'title cover').populate('tags', 'name').lean();
    res.json(items);
}
export async function reportContent(req, res) {
    const { targetType, targetId, reason } = req.body || {};
    if (!['review', 'comment'].includes(targetType) || !isId(targetId) ||
        typeof reason !== 'string' || reason.trim().length < 10 || reason.length > 500) {
        return res.status(400).json({ message: 'Indicá contenido válido y motivo de 10 a 500 caracteres.' });
    }
    const Model = targetType === 'review' ? Review : Comment;
    if (!await Model.exists({ _id: targetId, status: 'visible' })) {
        return res.status(404).json({ message: 'Contenido no encontrado.' });
    }
    res.status(201).json(await Report.create({ reporterId: req.user._id, targetType, targetId, reason: reason.trim() }));
}