import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, maxlength: 120 },
    saga: { type: String, trim: true, maxlength: 80, default: 'Sin saga' },
    sagaOrder: { type: Number, min: 0, max: 99, default: 0 },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    mainReview: { type: String, trim: true, default: '', maxlength: 6000 },
    cover: { type: String, default: '' }, // campo legado (URL antigua), no se usa en la web
    coverFile: { type: String, default: '', maxlength: 120 },
    coverFocusX: { type: Number, min: 0, max: 100, default: 50 },
    coverFocusY: { type: Number, min: 0, max: 100, default: 50 },
    gallery: [{ type: String }],
    releaseDate: { type: Date, default: null },
    developer: { type: String, default: '' },
    publisher: { type: String, default: '' },
    genres: [{ type: String }],
    platforms: [{ type: String }],
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
}, { timestamps: true });
schema.index({ title: 1 });
schema.index({ status: 1, saga: 1, sagaOrder: 1 });
export default mongoose.model('Game', schema);