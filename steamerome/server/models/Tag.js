import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
}, { timestamps: true });
export default mongoose.model('Tag', schema);