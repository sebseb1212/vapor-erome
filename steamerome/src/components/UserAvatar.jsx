// Un mismo avatar base (`public/assets/avatars/perfil.jpg`) se colorea de
// forma estable según el usuario. Cada persona puede reemplazarlo con su foto.
const angles = [0, 40, 90, 140, 190, 230, 275, 315];
function autoColor(user) {
    const id = String(user?._id || user?.id || user?.username || 'jugador');
    let code = 0;
    for (const char of id) code = (code * 31 + char.charCodeAt(0)) >>> 0;
    return code % angles.length;
}
export function UserAvatar({ user, size = 'md', className = '' }) {
    const profile = user?.profile || {};
    const choice = Number.isInteger(profile.avatarVariant) && profile.avatarVariant >= 0 && profile.avatarVariant < 8
        ? profile.avatarVariant : autoColor(user);
    const custom = typeof profile.avatarData === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(profile.avatarData);
    return <span className={`aero-avatar aero-avatar-${size} ${custom ? 'is-custom' : ''} ${className}`.trim()} title={user?.username || 'Jugador'}>
        <img src={custom ? profile.avatarData : '/assets/avatars/perfil.jpg'}
            alt={`Avatar de ${user?.profile?.displayName || user?.username || 'jugador'}`}
            style={custom ? undefined : { filter: `hue-rotate(${angles[choice]}deg) saturate(1.22)` }}
            loading="lazy"
            onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
        />
    </span>;
}
export const avatarColors = angles.map((_, index) => index);

export default UserAvatar;