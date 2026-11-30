import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    gameId: { type: mongoose.Schema.Types.ObjectId, ref: 'Game', required: true },
    content: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    sentiment: { type: String, enum: ['liked', 'disliked'], required: true },
    score: { type: Number, min: 1, max: 10, default: null },
    tags: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
    containsSpoiler: { type: Boolean, default: false },
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible' },
}, { timestamps: true });
schema.index({ gameId: 1, createdAt: -1 });
schema.index({ userId: 1, createdAt: -1 });
export default mongoose.model('Review', schema);