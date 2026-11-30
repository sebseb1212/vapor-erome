export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    if (err?.code === 11000) return res.status(409).json({ message: 'Ya existe un registro con esos datos.' });
    if (err?.name === 'ValidationError' || err?.name === 'CastError') {
        return res.status(400).json({ message: 'Los datos enviados no son válidos.' });
    }
    console.error(err);
    res.status(500).json({ message: 'Ocurrió un error en el servidor.' });
}

export const isId = (id) => /^[a-f\d]{24}$/i.test(id || '');
export const slugify = (value) => String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');