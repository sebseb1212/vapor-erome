import mongoose from 'mongoose';
const schema = new mongoose.Schema({
    reviewId: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    voteType: { type: String, enum: ['useful', 'not_useful'], required: true },
}, { timestamps: true });
schema.index({ reviewId: 1, userId: 1 }, { unique: true });
export default mongoose.model('ReviewVote', schema);