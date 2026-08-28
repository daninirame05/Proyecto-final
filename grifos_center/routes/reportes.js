const express = require('express');
const pool = require('../db/connection');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireRole('vendedor', 'admin'));

// GET /api/reportes/resumen - resumen para dashboard
router.get('/resumen', async (req, res, next) => {
  try {
    const [[ingresos]] = await pool.query(
      `SELECT COALESCE(SUM(total), 0) AS total_ingresos, COUNT(*) AS total_pedidos
       FROM pedidos WHERE estado != 'cancelado'`
    );
    const [[pendientes]] = await pool.query(
      `SELECT COUNT(*) AS pedidos_pendientes FROM pedidos WHERE estado = 'pendiente'`
    );
    const [[productos]] = await pool.query('SELECT COUNT(*) AS total_productos FROM productos WHERE activo = 1');
    const [alertas] = await pool.query(
      `SELECT COUNT(*) AS productos_stock_bajo FROM inventario_bodega WHERE cantidad <= stock_minimo`
    );

    res.json({
      total_ingresos: ingresos.total_ingresos,
      total_pedidos: ingresos.total_pedidos,
      pedidos_pendientes: pendientes.pedidos_pendientes,
      total_productos: productos.total_productos,
      productos_stock_bajo: alertas[0].productos_stock_bajo
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/reportes/ventas?desde=&hasta= - ingresos por dia
router.get('/ventas', async (req, res, next) => {
  try {
    const { desde, hasta } = req.query;
    let sql = `SELECT DATE(created_at) AS fecha, COUNT(*) AS pedidos, SUM(total) AS ingresos
               FROM pedidos WHERE estado != 'cancelado'`;
    const params = [];

    if (desde) {
      sql += ' AND created_at >= ?';
      params.push(desde);
    }
    if (hasta) {
      sql += ' AND created_at <= ?';
      params.push(hasta);
    }
    sql += ' GROUP BY DATE(created_at) ORDER BY fecha ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/reportes/productos-mas-vendidos
router.get('/productos-mas-vendidos', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.nombre, p.categoria, SUM(dp.cantidad) AS unidades_vendidas, SUM(dp.cantidad * dp.precio_unitario) AS ingresos
       FROM detalle_pedidos dp
       JOIN productos p ON p.id = dp.producto_id
       JOIN pedidos pe ON pe.id = dp.pedido_id
       WHERE pe.estado != 'cancelado'
       GROUP BY p.id, p.nombre, p.categoria
       ORDER BY unidades_vendidas DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/reportes/inventario-bajo
router.get('/inventario-bajo', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.nombre, p.categoria, ib.cantidad, ib.stock_minimo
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

module.exports = router;
