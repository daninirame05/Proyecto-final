const express = require('express');
const pool = require('../db/connection');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireRole('vendedor', 'admin'));

// GET /api/inventario
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT ib.id, ib.producto_id, ib.cantidad, ib.ubicacion, ib.stock_minimo, ib.updated_at,
              p.nombre, p.categoria, p.precio
       FROM inventario_bodega ib
       JOIN productos p ON p.id = ib.producto_id
       ORDER BY p.nombre ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/inventario/alertas - productos con stock bajo el minimo
router.get('/alertas', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT ib.producto_id, p.nombre, ib.cantidad, ib.stock_minimo
       FROM inventario_bodega ib
       JOIN productos p ON p.id = ib.producto_id
       WHERE ib.cantidad <= ib.stock_minimo
       ORDER BY ib.cantidad ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// PUT /api/inventario/:producto_id { cantidad, ubicacion, stock_minimo }
router.put('/:producto_id', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { cantidad, ubicacion, stock_minimo } = req.body;
    const [rows] = await conn.query('SELECT * FROM inventario_bodega WHERE producto_id = ?', [req.params.producto_id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Registro de inventario no encontrado.' });

    const actual = rows[0];
    await conn.beginTransaction();

    await conn.query(
      'UPDATE inventario_bodega SET cantidad = ?, ubicacion = ?, stock_minimo = ? WHERE producto_id = ?',
      [cantidad ?? actual.cantidad, ubicacion ?? actual.ubicacion, stock_minimo ?? actual.stock_minimo, req.params.producto_id]
    );

    if (cantidad != null) {
      await conn.query('UPDATE productos SET stock = ? WHERE id = ?', [cantidad, req.params.producto_id]);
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

module.exports = router;
