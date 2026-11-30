import Game from '../models/Game.js';
import Review from '../models/Review.js';
import Tag from '../models/Tag.js';
import { isId, slugify } from '../middlewares/errors.js';

export async function listGames(req, res) {
    const { q = '', genre = '', platform = '', tag = '', saga = '', sort = 'newest' } = req.query;
    const page = Math.max(1, Math.min(100000, parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(50, parseInt(req.query.limit, 10) || 12));
    const filter = { status: 'active' };
    if (typeof q === 'string' && q.trim()) {
        const text = q.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.title = { $regex: text, $options: 'i' };
    }
    if (genre) filter.genres = String(genre);
    if (platform) filter.platforms = String(platform);
    if (typeof saga === 'string' && saga.trim()) filter.saga = saga.trim().slice(0, 80);
    if (tag) {
        const record = await Tag.findOne({ slug: String(tag), status: 'active' });
        if (!record) return res.json({ items: [], total: 0, page, pages: 0 });
        const gameIds = await Review.distinct('gameId', { status: 'visible', tags: record._id });
        filter._id = { $in: gameIds };
    }
    const sorting = sort === 'title' ? { title: 1 } :
        sort === 'rating' ? { averageScore: -1, title: 1 } :
            sort === 'saga' ? { saga: 1, sagaOrder: 1, title: 1 } : { createdAt: -1 };
    const [result] = await Game.aggregate([
        { $match: filter },
        {
            $lookup: {
                from: 'reviews', let: { game: '$_id' }, pipeline: [
                    { $match: { $expr: { $and: [{ $eq: ['$gameId', '$$game'] }, { $eq: ['$status', 'visible'] }] } } },
                    { $project: { score: 1 } },
                ], as: 'publicReviews'
            }
        },
        { $addFields: { reviewCount: { $size: '$publicReviews' }, averageScore: { $avg: '$publicReviews.score' } } },
        { $project: { publicReviews: 0 } },
        { $sort: sorting },
        { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], meta: [{ $count: 'total' }] } },
    ]);
    const total = result.meta[0]?.total || 0;
    res.json({ items: result.items, total, page, pages: Math.ceil(total / limit) });
}

export async function getGame(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const game = await Game.findOne({ _id: req.params.id, status: 'active' }).lean();
    if (!game) return res.status(404).json({ message: 'Videojuego no encontrado.' });
    const [stats] = await Review.aggregate([
        { $match: { gameId: game._id, status: 'visible' } },
        { $group: { _id: null, reviewCount: { $sum: 1 }, averageScore: { $avg: '$score' } } },
    ]);
    res.json({ ...game, reviewCount: stats?.reviewCount || 0, averageScore: stats?.averageScore ?? null });
}

function checkGame(body) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.length > 120 ||
        typeof body.description !== 'string' || !body.description.trim() || body.description.length > 3000 ||
        (body.mainReview !== undefined && (typeof body.mainReview !== 'string' || body.mainReview.length > 6000)) ||
        !Array.isArray(body.genres) || !Array.isArray(body.platforms) ||
        body.genres.some((x) => typeof x !== 'string') || body.platforms.some((x) => typeof x !== 'string')) {
        return null;
    }
    // Archivos locales: no aceptamos rutas, barras ni URLs externas.
    const coverFile = String(body.coverFile || '').trim().toLowerCase();
    if (coverFile && !/^[a-z0-9][a-z0-9-]{0,100}\.(jpg|jpeg|png|webp|avif)$/.test(coverFile)) return null;
    const coverFocusX = Number(body.coverFocusX ?? 50);
    const coverFocusY = Number(body.coverFocusY ?? 50);
    if (![coverFocusX, coverFocusY].every((value) => Number.isFinite(value) && value >= 0 && value <= 100)) return null;
    if (body.releaseDate && Number.isNaN(Date.parse(body.releaseDate))) return null;
    return {
        title: body.title.trim(), slug: slugify(body.title), description: body.description.trim(),
        mainReview: typeof body.mainReview === 'string' ? body.mainReview.trim() : '',
        coverFile, coverFocusX, coverFocusY, releaseDate: body.releaseDate || null,
        developer: String(body.developer || '').trim().slice(0, 120),
        publisher: String(body.publisher || '').trim().slice(0, 120),
        genres: body.genres.map((x) => x.trim()).filter(Boolean).slice(0, 10),
        platforms: body.platforms.map((x) => x.trim()).filter(Boolean).slice(0, 10),
        saga: typeof body.saga === 'string' && body.saga.trim() ? body.saga.trim().slice(0, 80) : 'Sin saga',
        sagaOrder: Number.isInteger(Number(body.sagaOrder)) && Number(body.sagaOrder) >= 0 && Number(body.sagaOrder) <= 99
            ? Number(body.sagaOrder) : 0,
    };
}
export async function createGame(req, res) {
    const input = checkGame(req.body || {});
    if (!input || !input.slug) return res.status(400).json({ message: 'Completá correctamente los campos del juego.' });
    if (input.mainReview.length < 30) return res.status(400).json({ message: 'Escribí una reseña principal de al menos 30 caracteres.' });
    res.status(201).json(await Game.create(input));
}
export async function updateGame(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const input = checkGame(req.body || {});
    if (!input || !input.slug) return res.status(400).json({ message: 'Datos inválidos.' });
    const game = await Game.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    if (!game) return res.status(404).json({ message: 'Juego inexistente.' });
    res.json(game);
}
export async function disableGame(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const game = await Game.findByIdAndUpdate(req.params.id, { status: 'disabled' }, { new: true });
    if (!game) return res.status(404).json({ message: 'Juego inexistente.' });
    res.json({ message: 'Videojuego desactivado.' });
}