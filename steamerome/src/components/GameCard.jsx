import { Link } from 'react-router-dom';
import GameArtwork from './GameArtwork.jsx';

export default function GameCard({ game }) {
    const group = game.saga && game.saga !== 'Sin saga' ? game.saga : (game.genres?.slice(0, 2).join(' · ') || 'Videojuego');
    return <Link className="game-card aero-game-card" to={`/juegos/${game._id}`}>
        <div className="game-cover">
            <GameArtwork game={game} />
            <span className="game-cover-gloss" aria-hidden="true" />
            {game.averageScore != null && <span className="score-badge">★ {Number(game.averageScore).toFixed(1)}</span>}
        </div>
        <div className="game-card-body">
            <span className="eyebrow game-category">{group}</span>
            <h3>{game.title}</h3>
            <p>{game.description}</p>
            <div className="card-bottom"><span>{game.reviewCount ?? 0} reseñas</span><span>Ver ficha ↗</span></div>
        </div>
    </Link>;
}