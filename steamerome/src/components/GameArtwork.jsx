import { useEffect, useState } from 'react';
import { gameCoverPath, focal } from '../lib/gameImages.js';

export default function GameArtwork({ game, loading = 'lazy' }) {
    const path = gameCoverPath(game);
    const [valid, setValid] = useState(true);
    useEffect(() => setValid(true), [path]);
    return <>
        <span className="cover-monogram" aria-hidden="true">{game.title?.slice(0, 1) || '?'}</span>
        {valid && <img
            className="local-game-image"
            src={path}
            alt={`Portada de ${game.title || 'videojuego'}`}
            loading={loading}
            style={{ objectPosition: `${focal(game.coverFocusX)}% ${focal(game.coverFocusY)}%` }}
            onError={() => setValid(false)}
        />}
    </>;
}