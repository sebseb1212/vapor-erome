import { useState } from 'react';
import api, { errorMessage } from '../services/api.js';
import { useAuth } from '../pages/auth/AuthContext.jsx';
import UserAvatar, { avatarColors } from './UserAvatar.jsx';

async function makeAvatar(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error('Elegí una foto JPG, PNG o WEBP de hasta 5 MB.');
    }
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = () => reject(new Error('No se pudo abrir la imagen.'));
            image.src = url;
        });
        if (image.naturalWidth * image.naturalHeight > 25_000_000) throw new Error('La imagen tiene demasiados píxeles.');
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Tu navegador no admite el procesamiento de imágenes.');
        ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2,
            side, side, 0, 0, 256, 256);
        for (const quality of [0.88, 0.75, 0.60, 0.45]) {
            const data = canvas.toDataURL('image/jpeg', quality);
            if (data.length < 195000) return data;
        }
        throw new Error('No se pudo reducir la foto lo suficiente.');
    } finally { URL.revokeObjectURL(url); }
}

export default function AvatarSettings() {
    const { user, refresh } = useAuth();
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    async function upload(event) {
        const file = event.target.files?.[0];
        if (!file) return;
        setBusy(true); setNotice('');
        try {
            const avatarData = await makeAvatar(file);
            await api.put('/api/auth/me/avatar', { avatarData });
            await refresh(); setNotice('Tu foto de perfil ya se actualizó.');
        } catch (error) { setNotice(error.response ? errorMessage(error) : error.message); }
        finally { setBusy(false); event.target.value = ''; }
    }
    async function chooseColor(avatarVariant) {
        setBusy(true); setNotice('');
        try {
            await api.put('/api/auth/me/avatar-color', { avatarVariant });
            await refresh(); setNotice('Color actualizado.');
        } catch (error) { setNotice(errorMessage(error)); }
        finally { setBusy(false); }
    }
    async function reset() {
        setBusy(true); setNotice('');
        try { await api.delete('/api/auth/me/avatar'); await refresh(); setNotice('Volviste al avatar Aero.'); }
        catch (error) { setNotice(errorMessage(error)); }
        finally { setBusy(false); }
    }
    return <div className="panel avatar-settings">
        <span className="eyebrow highlight">IDENTIDAD EN LA COMUNIDAD</span>
        <h2>Foto de perfil</h2>
        <div className="avatar-current"><UserAvatar user={user} size="xl" /><div><strong>{user.profile?.displayName || user.username}</strong><p>Esta imagen aparecerá en el foro, las respuestas y tus reseñas.</p></div></div>
        <label className="avatar-file-label">Subir una foto propia (JPG, PNG o WEBP, hasta 5 MB)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={upload} disabled={busy} />
        </label>
        <div className="avatar-palette-header"><strong>O elegí un avatar Frutiger Aero</strong><p>El mismo ícono que compartiste, con distintos colores.</p></div>
        <div className="avatar-palette">{avatarColors.map((choice) => <button type="button" className="avatar-color-option" key={choice} disabled={busy}
            onClick={() => chooseColor(choice)} title={`Elegir color ${choice + 1}`}>
            <UserAvatar user={{ ...user, profile: { ...user.profile, avatarData: '', avatarVariant: choice } }} size="md" />
        </button>)}</div>
        {user.profile?.avatarData && <button className="btn btn-ghost btn-small" type="button" onClick={reset} disabled={busy}>Quitar mi foto personalizada</button>}
        {notice && <p className="inline-message" role="status">{notice}</p>}
    </div>;
}