const express = require('express');
const pool = require('../db/connection');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/productos?categoria=&buscar=
router.get('/', async (req, res, next) => {
  try {
    const { categoria, buscar } = req.query;
    let sql = 'SELECT * FROM productos WHERE activo = 1';
    const params = [];

    if (categoria) {
      sql += ' AND categoria = ?';
      params.push(categoria);
    }
    if (buscar) {
      sql += ' AND (nombre LIKE ? OR descripcion LIKE ?)';
      params.push(`%${buscar}%`, `%${buscar}%`);
    }
    sql += ' ORDER BY nombre ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/productos/categorias
router.get('/categorias', async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT DISTINCT categoria FROM productos WHERE activo = 1 ORDER BY categoria ASC'
    );
    res.json(rows.map((r) => r.categoria));
  } catch (err) {
    next(err);
  }
});

// GET /api/productos/:id
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/productos (vendedor/admin)
router.post('/', requireRole('vendedor', 'admin'), async (req, res, next) => {
  try {
    const { nombre, descripcion, categoria, precio, stock, imagen_url } = req.body;
    if (!nombre || !categoria || precio == null) {
      return res.status(400).json({ error: 'Nombre, categoria y precio son requeridos.' });
    }

    const [result] = await pool.query(
      'INSERT INTO productos (nombre, descripcion, categoria, precio, stock, imagen_url) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, descripcion || null, categoria, precio, stock || 0, imagen_url || null]
    );

    await pool.query(
      'INSERT INTO inventario_bodega (producto_id, cantidad, ubicacion) VALUES (?, ?, "Bodega Principal")',
      [result.insertId, stock || 0]
    );

    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/productos/:id (vendedor/admin)
router.put('/:id', requireRole('vendedor', 'admin'), async (req, res, next) => {
  try {
    const { nombre, descripcion, categoria, precio, stock, imagen_url, activo } = req.body;
    const [rows] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado.' });

    const actual = rows[0];
    await pool.query(
      `UPDATE productos SET nombre = ?, descripcion = ?, categoria = ?, precio = ?, stock = ?, imagen_url = ?, activo = ?
       WHERE id = ?`,
      [
        nombre ?? actual.nombre,
        descripcion ?? actual.descripcion,
        categoria ?? actual.categoria,
        precio ?? actual.precio,
        stock ?? actual.stock,
        imagen_url ?? actual.imagen_url,
        activo ?? actual.activo,
        req.params.id
      ]
    );

    const [updated] = await pool.query('SELECT * FROM productos WHERE id = ?', [req.params.id]);
    res.json(updated[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/productos/:id (vendedor/admin) - baja logica
router.delete('/:id', requireRole('vendedor', 'admin'), async (req, res, next) => {
  try {
    const [result] = await pool.query('UPDATE productos SET activo = 0 WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Producto no encontrado.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
