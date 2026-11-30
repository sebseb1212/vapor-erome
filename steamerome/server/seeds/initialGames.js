import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Game from '../models/Game.js';
import Tag from '../models/Tag.js';
import { slugify } from '../middlewares/errors.js';

// Las portadas se sirven desde /public/assets/games/ con nombre fijo local.
const games = [
    {
        title: 'Terraria', saga: 'Sin saga', sagaOrder: 0,
        genres: ['Sandbox', 'Supervivencia'], platforms: ['PC', 'Switch', 'PlayStation', 'Xbox'],
        description: 'Explorá, construí y enfrentá jefes en un mundo 2D lleno de secretos.',
        developer: 'Re-Logic', publisher: 'Re-Logic', releaseDate: '2011-05-16',
    },
    {
        title: 'Cyberpunk 2077', saga: 'Sin saga', sagaOrder: 0,
        genres: ['RPG', 'Acción'], platforms: ['PC', 'PlayStation', 'Xbox'],
        description: 'Viví una historia de ciencia ficción en Night City, con decisiones, combates e intrigas.',
        developer: 'CD PROJEKT RED', publisher: 'CD PROJEKT RED', releaseDate: '2020-12-10',
    },
    {
        title: "Uncharted: Drake's Fortune", saga: 'Uncharted', sagaOrder: 1,

        genres: ['Acción', 'Aventura'], platforms: ['PlayStation'],
        description: 'Nathan Drake comienza una aventura llena de ruinas, tesoros y peligros.',
        developer: 'Naughty Dog', publisher: 'Sony Computer Entertainment', releaseDate: '2007-11-19',
    },
    {
        title: 'Uncharted 2: Among Thieves', saga: 'Uncharted', sagaOrder: 2,

        genres: ['Acción', 'Aventura'], platforms: ['PlayStation'],
        description: 'Drake sigue la pista de una ciudad legendaria en una aventura cinematográfica.',
        developer: 'Naughty Dog', publisher: 'Sony Computer Entertainment', releaseDate: '2009-10-13',
    },
    {
        title: "Uncharted 3: Drake's Deception", saga: 'Uncharted', sagaOrder: 3,

        genres: ['Acción', 'Aventura'], platforms: ['PlayStation'],
        description: 'Drake investiga un misterio vinculado con una ciudad perdida en el desierto.',
        developer: 'Naughty Dog', publisher: 'Sony Computer Entertainment', releaseDate: '2011-11-01',
    },
    {
        title: "Uncharted 4: A Thief's End", saga: 'Uncharted', sagaOrder: 4,

        genres: ['Acción', 'Aventura'], platforms: ['PlayStation', 'PC'],
        description: 'Una última expedición lleva a Nathan Drake a enfrentar su pasado.',
        developer: 'Naughty Dog', publisher: 'Sony Interactive Entertainment', releaseDate: '2016-05-10',
    },
    {
        title: 'Devil May Cry', saga: 'Devil May Cry', sagaOrder: 1,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox', 'Switch'],
        description: 'Conocé a Dante, un cazador de demonios que combate con espada y pistolas.',
        developer: 'Capcom', publisher: 'Capcom', releaseDate: '2001-08-23',
    },
    {
        title: 'Devil May Cry 2', saga: 'Devil May Cry', sagaOrder: 2,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox', 'Switch'],
        description: 'Dante y Lucia se enfrentan a fuerzas demoníacas en una nueva aventura.',
        developer: 'Capcom', publisher: 'Capcom', releaseDate: '2003-01-25',
    },
    {
        title: "Devil May Cry 3: Dante's Awakening", saga: 'Devil May Cry', sagaOrder: 3,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox', 'Switch'],
        description: 'Una precuela sobre el joven Dante y su enfrentamiento con Vergil.',
        developer: 'Capcom', publisher: 'Capcom', releaseDate: '2005-02-17',
    },
    {
        title: 'Devil May Cry 4', saga: 'Devil May Cry', sagaOrder: 4,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox'],
        description: 'Nero entra en escena y comparte protagonismo con Dante en combates espectaculares.',
        developer: 'Capcom', publisher: 'Capcom', releaseDate: '2008-01-31',
    },
    {
        title: 'DmC: Devil May Cry', saga: 'Devil May Cry', sagaOrder: 5,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox'],
        description: 'Una reinterpretación de Dante en un universo independiente de los juegos numerados.',
        developer: 'Ninja Theory', publisher: 'Capcom', releaseDate: '2013-01-15',
    },
    {
        title: 'Devil May Cry 5', saga: 'Devil May Cry', sagaOrder: 6,

        genres: ['Acción', 'Hack and Slash'], platforms: ['PlayStation', 'PC', 'Xbox'],
        description: 'Dante, Nero y V se unen para enfrentar una amenaza demoníaca.',
        developer: 'Capcom', publisher: 'Capcom', releaseDate: '2019-03-08',
    },
    {
        title: 'Counter-Strike 2', saga: 'Sin saga', sagaOrder: 0,

        genres: ['Shooter', 'Competitivo'], platforms: ['PC'],
        description: 'Competí por equipos en partidas tácticas de disparos multijugador.',
        developer: 'Valve', publisher: 'Valve', releaseDate: '2023-09-27',
    },
    {
        title: 'Doki Doki Literature Club!', saga: 'Sin saga', sagaOrder: 0,

        genres: ['Novela visual', 'Terror psicológico'], platforms: ['PC'],
        description: 'Una novela visual que comienza como un club escolar y cambia de forma inesperada.',
        developer: 'Team Salvato', publisher: 'Team Salvato', releaseDate: '2017-09-22',
    },
];

const tagNames = ['Difícil', 'Buena trama', 'Para jugar con amigos', 'Sesiones largas', 'Online', 'Offline', 'Retro', 'Competitivo', 'Gráficos'];

try {
    await connectDB();

    for (const name of tagNames) {
        const slug = slugify(name);
        await Tag.updateOne({ slug }, { $setOnInsert: { name, slug, description: '' } }, { upsert: true });
    }

    // El seed solo incorpora videojuegos que falten. NO borra ni modifica reseñas
    // principales, juegos agregados por el administrador ni sus datos existentes.
    let created = 0;
    for (const { title, ...data } of games) {
        const slug = slugify(title);
        const result = await Game.updateOne(
            { slug },
            { $setOnInsert: { slug, title, ...data, coverFile: `${slug}.jpg`, coverFocusX: 50, coverFocusY: 50 } },
            { upsert: true, runValidators: true },
        );
        if (result.upsertedCount) created++;
    }
    console.log(`Seed seguro: ${created} juegos nuevos; los existentes no se modificaron.`);
    console.log('Portadas locales en steamerome/public/assets/games/');
} catch (error) {
    console.error('Error al actualizar el catálogo:', error);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}