import mongoose from 'mongoose';
const schema = new mongoose.Schema({
    suggestionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumSuggestion', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, minlength: 2, maxlength: 900 },
    status: { type: String, enum: ['visible', 'hidden'], default: 'visible' },
}, { timestamps: true });
schema.index({ suggestionId: 1, status: 1, createdAt: 1 });
export default mongoose.model('ForumComment', schema);