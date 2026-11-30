import mongoose from 'mongoose';
const schema = new mongoose.Schema({
    reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 1000 },
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible' },
}, { timestamps: true });
schema.index({ reviewId: 1, createdAt: 1 });
export default mongoose.model('Comment', schema);