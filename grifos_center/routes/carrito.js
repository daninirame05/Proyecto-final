const express = require('express');
const pool = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

// GET /api/carrito
router.get('/', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT ci.id, ci.cantidad, p.id AS producto_id, p.nombre, p.precio, p.stock, p.imagen_url,
              (ci.cantidad * p.precio) AS subtotal
       FROM carrito_items ci
       JOIN productos p ON p.id = ci.producto_id
       WHERE ci.usuario_id = ?
       ORDER BY ci.created_at DESC`,
      [req.session.user.id]
    );
    const total = rows.reduce((acc, r) => acc + Number(r.subtotal), 0);
    res.json({ items: rows, total });
  } catch (err) {
    next(err);
  }
});

// POST /api/carrito { producto_id, cantidad }
router.post('/', async (req, res, next) => {
  try {
    const { producto_id, cantidad } = req.body;
    if (!producto_id || !cantidad || cantidad < 1) {
      return res.status(400).json({ error: 'Producto y cantidad validos son requeridos.' });
    }

    const [productos] = await pool.query('SELECT stock FROM productos WHERE id = ? AND activo = 1', [producto_id]);
    if (productos.length === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
    if (productos[0].stock < cantidad) {
      return res.status(409).json({ error: 'Stock insuficiente para la cantidad solicitada.' });
    }

    await pool.query(
      `INSERT INTO carrito_items (usuario_id, producto_id, cantidad) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE cantidad = cantidad + VALUES(cantidad)`,
      [req.session.user.id, producto_id, cantidad]
    );

    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// PUT /api/carrito/:id { cantidad }
router.put('/:id', async (req, res, next) => {
  try {
    const { cantidad } = req.body;
    if (!cantidad || cantidad < 1) {
      return res.status(400).json({ error: 'Cantidad invalida.' });
    }

    const [result] = await pool.query(
      'UPDATE carrito_items SET cantidad = ? WHERE id = ? AND usuario_id = ?',
      [cantidad, req.params.id, req.session.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Item no encontrado en el carrito.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/carrito/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const [result] = await pool.query(
      'DELETE FROM carrito_items WHERE id = ? AND usuario_id = ?',
      [req.params.id, req.session.user.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Item no encontrado en el carrito.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// POST /api/carrito/checkout { direccion_envio, codigo_descuento, notas }
router.post('/checkout', async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { direccion_envio, codigo_descuento, notas } = req.body;

    await conn.beginTransaction();

    const [items] = await conn.query(
      `SELECT ci.id AS carrito_id, ci.cantidad, p.id AS producto_id, p.precio, p.stock, p.nombre
       FROM carrito_items ci
       JOIN productos p ON p.id = ci.producto_id
       WHERE ci.usuario_id = ?
       FOR UPDATE`,
      [req.session.user.id]
    );

    if (items.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: 'El carrito esta vacio.' });
    }

    for (const item of items) {
      if (item.stock < item.cantidad) {
        await conn.rollback();
        return res.status(409).json({ error: `Stock insuficiente para "${item.nombre}".` });
      }
    }

    let descuentoId = null;
    let porcentaje = 0;
    if (codigo_descuento) {
      const [descuentos] = await conn.query(
        'SELECT id, porcentaje FROM descuentos WHERE codigo = ? AND activo = 1 AND (fecha_expiracion IS NULL OR fecha_expiracion >= CURDATE())',
        [codigo_descuento]
      );
      if (descuentos.length > 0) {
        descuentoId = descuentos[0].id;
        porcentaje = Number(descuentos[0].porcentaje);
      }
    }

    const subtotal = items.reduce((acc, i) => acc + i.cantidad * Number(i.precio), 0);
    const total = Number((subtotal * (1 - porcentaje / 100)).toFixed(2));

    const [pedidoResult] = await conn.query(
      'INSERT INTO pedidos (usuario_id, total, descuento_id, estado, direccion_envio, notas) VALUES (?, ?, ?, "confirmado", ?, ?)',
      [req.session.user.id, total, descuentoId, direccion_envio || null, notas || null]
    );
    const pedidoId = pedidoResult.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
        [pedidoId, item.producto_id, item.cantidad, item.precio]
      );
      await conn.query('UPDATE productos SET stock = stock - ? WHERE id = ?', [item.cantidad, item.producto_id]);
      await conn.query(
        'UPDATE inventario_bodega SET cantidad = cantidad - ? WHERE producto_id = ?',
        [item.cantidad, item.producto_id]
      );
    }

    await conn.query('DELETE FROM carrito_items WHERE usuario_id = ?', [req.session.user.id]);

    const [vendedores] = await conn.query('SELECT id FROM usuarios WHERE rol IN ("vendedor", "admin")');
    for (const v of vendedores) {
      await conn.query(
        'INSERT INTO notificaciones (usuario_id, tipo, mensaje, referencia_id) VALUES (?, "pedido", ?, ?)',
        [v.id, `Nuevo pedido en linea #${pedidoId} de ${req.session.user.nombre}`, pedidoId]
      );
    }

    await conn.commit();
    res.status(201).json({ ok: true, pedido_id: pedidoId, total });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

module.exports = router;
