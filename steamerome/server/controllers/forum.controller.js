import ForumSuggestion from '../models/ForumSuggestion.js';
import ForumVote from '../models/ForumVote.js';
import ForumComment from '../models/ForumComment.js';
import { isId } from '../middlewares/errors.js';

const visible = { status: { $ne: 'hidden' } };
const validStatuses = ['pending', 'reviewing', 'added', 'rejected'];
const authorFields = 'username profile.displayName profile.avatarData profile.avatarVariant';
const clean = (value) => typeof value === 'string' ? value.trim() : '';

export async function listSuggestions(req, res) {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const sort = req.query.sort === 'popular' ? 'popular' : 'newest';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const q = clean(req.query.q).slice(0, 80);
    const filter = { ...visible };
    if (validStatuses.includes(status)) filter.status = status;
    if (q) {
        const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [{ gameTitle: { $regex: escaped, $options: 'i' } }, { saga: { $regex: escaped, $options: 'i' } }];
    }
    const [total, items] = await Promise.all([
        ForumSuggestion.countDocuments(filter),
        ForumSuggestion.aggregate([
            { $match: filter },
            { $lookup: { from: 'forumvotes', localField: '_id', foreignField: 'suggestionId', as: 'voters' } },
            { $addFields: { voteCount: { $size: '$voters' } } },
            { $project: { voters: 0 } },
            { $sort: sort === 'popular' ? { voteCount: -1, createdAt: -1 } : { createdAt: -1 } },
            { $skip: (page - 1) * 10 }, { $limit: 10 },
        ]),
    ]);
    await ForumSuggestion.populate(items, { path: 'userId', select: authorFields });
    if (req.user && items.length) {
        const votes = await ForumVote.find({ userId: req.user._id, suggestionId: { $in: items.map((s) => s._id) } }).select('suggestionId').lean();
        const voted = new Set(votes.map((v) => String(v.suggestionId)));
        items.forEach((item) => { item.voted = voted.has(String(item._id)); });
    }
    res.json({ items, total, page, pages: Math.ceil(total / 10) });
}

export async function createSuggestion(req, res) {
    const gameTitle = clean(req.body?.gameTitle);
    const saga = clean(req.body?.saga);
    const content = clean(req.body?.content);
    if (gameTitle.length < 2 || gameTitle.length > 100 || saga.length > 80 || content.length < 20 || content.length > 1200) {
        return res.status(400).json({ message: 'Indicá el juego (2–100 caracteres) y por qué agregarlo (20–1200 caracteres).' });
    }
    // Límite simple para evitar que una misma cuenta inunde el foro.
    const lastDay = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (await ForumSuggestion.countDocuments({ userId: req.user._id, createdAt: { $gte: lastDay } }) >= 5) {
        return res.status(429).json({ message: 'Podés publicar hasta 5 sugerencias por día.' });
    }
    const item = await ForumSuggestion.create({ userId: req.user._id, gameTitle, saga, content });
    res.status(201).json(item);
}

export async function voteSuggestion(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    if (!await ForumSuggestion.exists({ _id: req.params.id, ...visible })) return res.status(404).json({ message: 'Sugerencia no encontrada.' });
    const query = { suggestionId: req.params.id, userId: req.user._id };
    const removed = await ForumVote.findOneAndDelete(query);
    if (!removed) await ForumVote.create(query);
    res.json({ voted: !removed, voteCount: await ForumVote.countDocuments({ suggestionId: req.params.id }) });
}

export async function listComments(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    if (!await ForumSuggestion.exists({ _id: req.params.id, ...visible })) return res.status(404).json({ message: 'Sugerencia no encontrada.' });
    const items = await ForumComment.find({ suggestionId: req.params.id, status: 'visible' })
        .sort({ createdAt: 1 }).limit(100).populate('userId', authorFields).lean();
    res.json(items);
}

export async function createComment(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    if (!await ForumSuggestion.exists({ _id: req.params.id, ...visible })) return res.status(404).json({ message: 'Sugerencia no encontrada.' });
    const content = clean(req.body?.content);
    if (content.length < 2 || content.length > 900) return res.status(400).json({ message: 'Tu respuesta debe tener entre 2 y 900 caracteres.' });
    const lastDay = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (await ForumComment.countDocuments({ userId: req.user._id, createdAt: { $gte: lastDay } }) >= 30) {
        return res.status(429).json({ message: 'Alcanzaste el límite de respuestas por hoy.' });
    }
    const item = await ForumComment.create({ suggestionId: req.params.id, userId: req.user._id, content });
    res.status(201).json(item);
}

export async function updateSuggestionStatus(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    if (!validStatuses.includes(req.body?.status)) return res.status(400).json({ message: 'Estado inválido.' });
    const item = await ForumSuggestion.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: 'Sugerencia no encontrada.' });
    res.json(item);
}

export async function hideSuggestion(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const item = await ForumSuggestion.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Sugerencia no encontrada.' });
    if (String(item.userId) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'No podés retirar esta sugerencia.' });
    item.status = 'hidden'; await item.save();
    res.json({ message: 'Sugerencia retirada del foro.' });
}

export async function hideComment(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const item = await ForumComment.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Respuesta no encontrada.' });
    if (String(item.userId) !== String(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'No podés retirar esta respuesta.' });
    item.status = 'hidden'; await item.save();
    res.json({ message: 'Respuesta retirada.' });
}