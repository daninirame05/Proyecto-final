const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db/connection');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contrasena son requeridos.' });
    }

    const [rows] = await pool.query(
      'SELECT id, nombre, email, password, rol, activo FROM usuarios WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales invalidas.' });
    }

    const usuario = rows[0];
    if (!usuario.activo) {
      return res.status(403).json({ error: 'Usuario inactivo. Contacte al administrador.' });
    }

    const match = await bcrypt.compare(password, usuario.password);
    if (!match) {
      return res.status(401).json({ error: 'Credenciales invalidas.' });
    }

    req.session.user = {
      id: usuario.id,
      nombre: usuario.nombre,
      email: usuario.email,
      rol: usuario.rol
    };

    res.json({ user: req.session.user });
  } catch (err) {
    next(err);
  }
});

// POST /api/logout
router.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

// GET /api/session
router.get('/session', (req, res) => {
  if (req.session && req.session.user) {
    return res.json({ user: req.session.user });
  }
  res.status(401).json({ error: 'No hay sesion activa.' });
});

// POST /api/registro (auto-registro de clientes)
router.post('/registro', async (req, res, next) => {
  try {
    const { nombre, email, password, telefono, direccion } = req.body;
    if (!nombre || !email || !password) {
      return res.status(400).json({ error: 'Nombre, email y contrasena son requeridos.' });
    }

    const [existing] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese email.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO usuarios (nombre, email, password, rol, telefono, direccion) VALUES (?, ?, ?, "cliente", ?, ?)',
      [nombre, email, hash, telefono || null, direccion || null]
    );

    req.session.user = { id: result.insertId, nombre, email, rol: 'cliente' };
    res.status(201).json({ user: req.session.user });
  } catch (err) {
    next(err);
  }
});

// PUT /api/password
router.put('/password', requireAuth, async (req, res, next) => {
  try {
    const { actual, nueva } = req.body;
    if (!actual || !nueva) {
      return res.status(400).json({ error: 'Contrasena actual y nueva son requeridas.' });
    }

    const [rows] = await pool.query('SELECT password FROM usuarios WHERE id = ?', [req.session.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado.' });
    }

    const match = await bcrypt.compare(actual, rows[0].password);
    if (!match) {
      return res.status(401).json({ error: 'La contrasena actual no es correcta.' });
    }

    const hash = await bcrypt.hash(nueva, 10);
    await pool.query('UPDATE usuarios SET password = ? WHERE id = ?', [hash, req.session.user.id]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
