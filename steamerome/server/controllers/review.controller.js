import Review from '../models/Review.js';
import Game from '../models/Game.js';
import Tag from '../models/Tag.js';
import { isId } from '../middlewares/errors.js';

export async function listForGame(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const filter = { gameId: req.params.id, status: 'visible' };
    const [items, total] = await Promise.all([
        Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * 10).limit(10)
            .populate('userId', 'username profile.displayName profile.avatarData profile.avatarVariant').populate('tags', 'name slug').lean(),
        Review.countDocuments(filter),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / 10) });
}

async function inputReview(body) {
    if (typeof body.content !== 'string' || body.content.trim().length < 10 || body.content.length > 5000 ||
        !['liked', 'disliked'].includes(body.sentiment) || !Array.isArray(body.tags) || body.tags.length > 9 ||
        body.tags.some((id) => !isId(id))) return null;
    const score = body.score === '' || body.score == null ? null : Number(body.score);
    if (score !== null && (!Number.isInteger(score) || score < 1 || score > 10)) return null;
    const ids = [...new Set(body.tags)];
    if (await Tag.countDocuments({ _id: { $in: ids }, status: 'active' }) !== ids.length) return null;
    return {
        content: body.content.trim(), sentiment: body.sentiment, score,
        tags: ids, containsSpoiler: body.containsSpoiler === true
    };
}
export async function createReview(req, res) {
    const body = req.body || {};
    if (!isId(body.gameId)) return res.status(400).json({ message: 'Juego inválido.' });
    const game = await Game.findOne({ _id: body.gameId, status: 'active' });
    if (!game) return res.status(404).json({ message: 'Juego no disponible.' });
    const data = await inputReview(body);
    if (!data) return res.status(400).json({ message: 'Revisá el texto (mínimo 10 caracteres), valoración, puntuación y etiquetas.' });
    const review = await Review.create({ ...data, userId: req.user._id, gameId: game._id });
    res.status(201).json(review);
}
export async function updateReview(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Reseña inexistente.' });
    if (String(review.userId) !== String(req.user._id)) return res.status(403).json({ message: 'Solo podés editar tus reseñas.' });
    if (review.status !== 'visible') return res.status(403).json({ message: 'La reseña está moderada.' });
    const input = await inputReview(req.body || {});
    if (!input) return res.status(400).json({ message: 'Datos de la reseña inválidos.' });
    Object.assign(review, input);
    await review.save();
    res.json(review);
}
export async function deleteReview(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Reseña inexistente.' });
    if (String(review.userId) !== String(req.user._id) && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'No podés eliminar esta reseña.' });
    }
    review.status = 'hidden';
    await review.save();
    res.json({ message: 'Reseña retirada de la vista pública.' });
}