const express = require('express');
const pool = require('../db/connection');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireRole('vendedor', 'admin'));

// GET /api/pedidos-online?estado= - todos los pedidos en linea de los clientes
router.get('/', async (req, res, next) => {
  try {
    const { estado } = req.query;
    let sql = `SELECT p.*, u.nombre AS cliente_nombre, u.email AS cliente_email
               FROM pedidos p
               JOIN usuarios u ON u.id = p.usuario_id`;
    const params = [];
    if (estado) {
      sql += ' WHERE p.estado = ?';
      params.push(estado);
    }
    sql += ' ORDER BY p.created_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/pedidos-online/:id
router.get('/:id', async (req, res, next) => {
  try {
    const [pedidos] = await pool.query(
      `SELECT p.*, u.nombre AS cliente_nombre, u.email AS cliente_email, u.telefono AS cliente_telefono
       FROM pedidos p JOIN usuarios u ON u.id = p.usuario_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (pedidos.length === 0) return res.status(404).json({ error: 'Pedido no encontrado.' });

    const [detalle] = await pool.query(
      `SELECT dp.cantidad, dp.precio_unitario, p.nombre, p.imagen_url
       FROM detalle_pedidos dp JOIN productos p ON p.id = dp.producto_id
       WHERE dp.pedido_id = ?`,
      [req.params.id]
    );

    res.json({ ...pedidos[0], detalle });
  } catch (err) {
    next(err);
  }
});

// PUT /api/pedidos-online/:id { estado }
router.put('/:id', async (req, res, next) => {
  try {
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ error: 'Estado invalido.' });
    }

    const [result] = await pool.query('UPDATE pedidos SET estado = ? WHERE id = ?', [estado, req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Pedido no encontrado.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/pedidos-online/notificaciones/nuevas - polling cada 20s
router.get('/notificaciones/nuevas', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM notificaciones WHERE usuario_id = ? AND leido = 0 ORDER BY created_at DESC',
      [req.session.user.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// PUT /api/pedidos-online/notificaciones/:id/leido
router.put('/notificaciones/:id/leido', async (req, res, next) => {
  try {
    await pool.query(
      'UPDATE notificaciones SET leido = 1 WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.session.user.id]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
