// En Vite los archivos de public/assets/games se usan en tiempo de ejecución;
// no requieren importaciones ni dependencia de Steam/CDN externas.
export function filenameForGame(title = '') {
    const slug = String(title).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `${slug || 'sin-portada'}.jpg`;
}
export function gameCoverPath(game = {}) {
    const filename = typeof game.coverFile === 'string' &&
        /^[a-z0-9][a-z0-9-]{0,100}\.(jpg|jpeg|png|webp|avif)$/.test(game.coverFile)
        ? game.coverFile : filenameForGame(game.title);
    return `/assets/games/${filename}`;
}
export const focal = (n) => Number.isFinite(Number(n)) ? Math.max(0, Math.min(100, Number(n))) : 50;