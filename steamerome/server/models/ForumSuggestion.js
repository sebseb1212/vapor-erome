import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    gameTitle: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    saga: { type: String, trim: true, maxlength: 80, default: '' },
    content: { type: String, required: true, trim: true, minlength: 20, maxlength: 1200 },
    status: { type: String, enum: ['pending', 'reviewing', 'added', 'rejected', 'hidden'], default: 'pending' },
}, { timestamps: true });
schema.index({ status: 1, createdAt: -1 });
schema.index({ gameTitle: 1 });
export default mongoose.model('ForumSuggestion', schema);