const express = require('express');
const pool = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

// GET /api/pedidos - pedidos del usuario autenticado (cliente)
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY created_at DESC',
      [req.session.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/pedidos/:id - detalle de un pedido propio
router.get('/:id', async (req, res, next) => {
  try {
    const [pedidos] = await pool.query(
      'SELECT * FROM pedidos WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (pedidos.length === 0) return res.status(404).json({ error: 'Pedido no encontrado.' });

    const [detalle] = await pool.query(
      `SELECT dp.cantidad, dp.precio_unitario, p.nombre, p.imagen_url
       FROM detalle_pedidos dp
       JOIN productos p ON p.id = dp.producto_id
       WHERE dp.pedido_id = ?`,
      [req.params.id]
    );

    res.json({ ...pedidos[0], detalle });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
