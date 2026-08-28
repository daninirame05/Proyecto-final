const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/connection');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/usuarios/perfil - perfil propio (cualquier usuario autenticado)
router.get('/perfil', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, email, rol, telefono, direccion, created_at FROM usuarios WHERE id = ?',
      [req.session.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/usuarios/perfil - actualizar datos propios
router.put('/perfil', requireAuth, async (req, res, next) => {
  try {
    const { nombre, telefono, direccion } = req.body;
    const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.session.user.id]);
    const actual = rows[0];

    await pool.query(
      'UPDATE usuarios SET nombre = ?, telefono = ?, direccion = ? WHERE id = ?',
      [nombre ?? actual.nombre, telefono ?? actual.telefono, direccion ?? actual.direccion, req.session.user.id]
    );

    req.session.user.nombre = nombre ?? actual.nombre;
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// GET /api/usuarios - listado (solo admin)
router.get('/', requireRole('admin'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, email, rol, telefono, direccion, activo, created_at FROM usuarios ORDER BY nombre ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/usuarios - crear empleado (solo admin)
router.post('/', requireRole('admin'), async (req, res, next) => {
  try {
    const { nombre, email, password, rol, telefono, direccion } = req.body;
    if (!nombre || !email || !password || !rol) {
      return res.status(400).json({ error: 'Nombre, email, contrasena y rol son requeridos.' });
    }

    const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese email.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO usuarios (nombre, email, password, rol, telefono, direccion) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre, email, hash, rol, telefono || null, direccion || null]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    next(err);
  }
});

// PUT /api/usuarios/:id - actualizar rol/estado (solo admin)
router.put('/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const { nombre, rol, activo, telefono, direccion } = req.body;
    const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Usuario no encontrado.' });

    const actual = rows[0];
    await pool.query(
      'UPDATE usuarios SET nombre = ?, rol = ?, activo = ?, telefono = ?, direccion = ? WHERE id = ?',
      [
        nombre ?? actual.nombre,
        rol ?? actual.rol,
        activo ?? actual.activo,
        telefono ?? actual.telefono,
        direccion ?? actual.direccion,
        req.params.id
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
