import mongoose from 'mongoose';
const schema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    gameId: { type: mongoose.Schema.Types.ObjectId, ref: 'Game', required: true },
}, { timestamps: true });
schema.index({ userId: 1, gameId: 1 }, { unique: true });
export default mongoose.model('Favorite', schema);