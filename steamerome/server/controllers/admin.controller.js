import User from '../models/User.js';
import Game from '../models/Game.js';
import Review from '../models/Review.js';
import Comment from '../models/Comment.js';
import Report from '../models/Report.js';
import Tag from '../models/Tag.js';
import { isId } from '../middlewares/errors.js';

export async function dashboard(req, res) {
    const [games, users, reviews, comments, reports] = await Promise.all([
        Game.countDocuments({ status: 'active' }), User.countDocuments(),
        Review.countDocuments({ status: 'visible' }), Comment.countDocuments({ status: 'visible' }),
        Report.countDocuments({ status: 'pending' }),
    ]);
    res.json({ games, users, reviews, comments, reports });
}
export async function games(req, res) {
    res.json(await Game.find().sort({ createdAt: -1 }).lean());
}
export async function tags(req, res) {
    res.json(await Tag.find().sort({ name: 1 }).lean());
}
export async function users(req, res) {
    res.json(await User.find().select('username email role status isOwner profile.avatarData profile.avatarVariant createdAt').sort({ createdAt: -1 }).limit(200).lean());
}
export async function changeUser(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const { role, status } = req.body || {};
    if (role === undefined && status === undefined) {
        return res.status(400).json({ message: 'Indicá el rol o estado que querés cambiar.' });
    }
    if (role !== undefined && !['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Rol inválido.' });
    }
    if (status !== undefined && !['active', 'disabled'].includes(status)) {
        return res.status(400).json({ message: 'Estado inválido.' });
    }

    const target = await User.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'Usuario inexistente.' });

    // El rol principal nunca se puede quitar ni desactivar desde la página.
    if (target.isOwner) {
        return res.status(403).json({ message: 'La cuenta principal está protegida.' });
    }

    // Solo el administrador principal decide quién recibe privilegios de admin.
    if (role !== undefined && !req.user.isOwner) {
        return res.status(403).json({ message: 'Solo el administrador principal puede asignar o retirar administradores.' });
    }
    // Un administrador secundario tampoco puede deshabilitar a otro admin.
    if (target.role === 'admin' && status !== undefined && !req.user.isOwner) {
        return res.status(403).json({ message: 'Solo el administrador principal puede modificar otros administradores.' });
    }
    if (String(req.user._id) === String(target._id) && (role === 'user' || status === 'disabled')) {
        return res.status(400).json({ message: 'No podés quitarte tu propio acceso administrativo.' });
    }
    if (target.role === 'admin' && target.status === 'active' && (role === 'user' || status === 'disabled')) {
        const activeAdmins = await User.countDocuments({ role: 'admin', status: 'active' });
        if (activeAdmins <= 1) {
            return res.status(409).json({ message: 'Debe permanecer al menos un administrador activo.' });
        }
    }

    // Se actualizan exclusivamente los campos permitidos.
    if (role !== undefined) target.role = role;
    if (status !== undefined) target.status = status;
    await target.save();
    res.json({
        _id: target._id,
        username: target.username,
        email: target.email,
        role: target.role,
        status: target.status,
        isOwner: Boolean(target.isOwner),
    });
}
export async function reports(req, res) {
    res.json(await Report.find().sort({ status: 1, createdAt: -1 }).limit(100)
        .populate('reporterId', 'username').populate('reviewedBy', 'username').lean());
}
export async function moderate(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const { decision } = req.body || {};
    if (!['hide', 'restore', 'dismiss'].includes(decision)) return res.status(400).json({ message: 'Decisión inválida.' });
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Denuncia inexistente.' });
    const Model = report.targetType === 'review' ? Review : Comment;
    if (decision !== 'dismiss') {
        const item = await Model.findByIdAndUpdate(report.targetId, { status: decision === 'hide' ? 'hidden' : 'visible' });
        if (!item) return res.status(404).json({ message: 'El contenido denunciado ya no existe.' });
    }
    report.status = decision === 'dismiss' ? 'dismissed' : 'resolved';
    report.reviewedBy = req.user._id;
    await report.save();
    res.json({ message: 'Denuncia revisada.' });
}