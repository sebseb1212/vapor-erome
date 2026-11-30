import mongoose from 'mongoose';

const schema = new mongoose.Schema({
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    // Única cuenta principal: no se puede establecer desde el registro ni desde /admin/users.
    isOwner: { type: Boolean, default: false, immutable: true },
    status: { type: String, enum: ['active', 'disabled'], default: 'active' },
    profile: {
        displayName: { type: String, default: '' },
        bio: { type: String, default: '', maxlength: 250 },
        avatarVariant: { type: Number, min: 0, max: 7, default: null },
        avatarData: { type: String, default: '', maxlength: 230000 },
    },
}, { timestamps: true });

// Permite muchos usuarios normales, pero como máximo un propietario.
schema.index({ isOwner: 1 }, { unique: true, partialFilterExpression: { isOwner: true } });

export default mongoose.model('User', schema);