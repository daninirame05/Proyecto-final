const express = require('express');
const pool = require('../db/connection');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireRole('vendedor', 'admin'));

// GET /api/ordenes
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT oc.*, u.nombre AS creado_por_nombre
       FROM ordenes_compra oc
       LEFT JOIN usuarios u ON u.id = oc.creado_por
       ORDER BY oc.fecha_orden DESC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/ordenes/:id
router.get('/:id', async (req, res, next) => {
  try {
    const [ordenes] = await pool.query('SELECT * FROM ordenes_compra WHERE id = ?', [req.params.id]);
    if (ordenes.length === 0) return res.status(404).json({ error: 'Orden no encontrada.' });

    const [detalle] = await pool.query(
      `SELECT doc.cantidad, doc.precio_unitario, p.nombre, p.id AS producto_id
       FROM detalle_ordenes_compra doc
       JOIN productos p ON p.id = doc.producto_id
       WHERE doc.orden_id = ?`,
      [req.params.id]
    );

    res.json({ ...ordenes[0], detalle });
  } catch (err) {
    next(err);
  }
});

// POST /api/ordenes { proveedor, items: [{producto_id, cantidad, precio_unitario}] }
router.post('/', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { proveedor, items } = req.body;
    if (!proveedor || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Proveedor e items son requeridos.' });
    }

    const total = items.reduce((acc, i) => acc + i.cantidad * i.precio_unitario, 0);

    await conn.beginTransaction();
    const [result] = await conn.query(
      'INSERT INTO ordenes_compra (proveedor, total, creado_por) VALUES (?, ?, ?)',
      [proveedor, total, req.session.user.id]
    );
    const ordenId = result.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO detalle_ordenes_compra (orden_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
        [ordenId, item.producto_id, item.cantidad, item.precio_unitario]
      );
    }

    await conn.commit();
    res.status(201).json({ ok: true, orden_id: ordenId });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// PUT /api/ordenes/:id { estado }
router.put('/:id', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { estado } = req.body;
    const estadosValidos = ['pendiente', 'aprobada', 'recibida', 'cancelada'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({ error: 'Estado invalido.' });
    }

    const [ordenes] = await conn.query('SELECT * FROM ordenes_compra WHERE id = ?', [req.params.id]);
    if (ordenes.length === 0) return res.status(404).json({ error: 'Orden no encontrada.' });

    await conn.beginTransaction();

    if (estado === 'recibida' && ordenes[0].estado !== 'recibida') {
      const [detalle] = await conn.query('SELECT producto_id, cantidad FROM detalle_ordenes_compra WHERE orden_id = ?', [req.params.id]);
      for (const item of detalle) {
        await conn.query('UPDATE productos SET stock = stock + ? WHERE id = ?', [item.cantidad, item.producto_id]);
        await conn.query(
          'UPDATE inventario_bodega SET cantidad = cantidad + ? WHERE producto_id = ?',
          [item.cantidad, item.producto_id]
        );
      }
      await conn.query('UPDATE ordenes_compra SET estado = ?, fecha_recepcion = NOW() WHERE id = ?', [estado, req.params.id]);
    } else {
      await conn.query('UPDATE ordenes_compra SET estado = ? WHERE id = ?', [estado, req.params.id]);
    }

    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// DELETE /api/ordenes/:id - solo si esta pendiente
router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM ordenes_compra WHERE id = ? AND estado = "pendiente"',
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(409).json({ error: 'Solo se pueden eliminar ordenes pendientes.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
