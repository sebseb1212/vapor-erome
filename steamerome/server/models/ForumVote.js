import mongoose from 'mongoose';
const schema = new mongoose.Schema({
    suggestionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ForumSuggestion', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
schema.index({ suggestionId: 1, userId: 1 }, { unique: true });
export default mongoose.model('ForumVote', schema);