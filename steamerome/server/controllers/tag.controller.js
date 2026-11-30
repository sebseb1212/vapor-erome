import Tag from '../models/Tag.js';
import { isId, slugify } from '../middlewares/errors.js';

export async function listTags(req, res) {
    res.json(await Tag.find({ status: 'active' }).sort({ name: 1 }).lean());
}
export async function createTag(req, res) {
    const name = String(req.body?.name || '').trim();
    if (name.length < 2 || name.length > 50) return res.status(400).json({ message: 'Etiqueta inválida.' });
    res.status(201).json(await Tag.create({ name, slug: slugify(name), description: String(req.body?.description || '').slice(0, 200) }));
}
export async function updateTag(req, res) {
    if (!isId(req.params.id)) return res.status(400).json({ message: 'ID inválido.' });
    const { name, description, status } = req.body || {};
    const update = {};
    if (name !== undefined) {
        if (typeof name !== 'string' || name.trim().length < 2 || name.length > 50) return res.status(400).json({ message: 'Nombre inválido.' });
        update.name = name.trim(); update.slug = slugify(name);
    }
    if (description !== undefined) update.description = String(description).slice(0, 200);
    if (status !== undefined) {
        if (!['active', 'disabled'].includes(status)) return res.status(400).json({ message: 'Estado inválido.' });
        update.status = status;
    }
    const tag = await Tag.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!tag) return res.status(404).json({ message: 'Etiqueta no encontrada.' });
    res.json(tag);
}