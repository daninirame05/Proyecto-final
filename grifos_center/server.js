require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');

const pool = require('./db/connection');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const productosRoutes = require('./routes/productos');
const carritoRoutes = require('./routes/carrito');
const pedidosRoutes = require('./routes/pedidos');
const inventarioRoutes = require('./routes/inventario');
const ordenesCompraRoutes = require('./routes/ordenes_compra');
const pedidosOnlineRoutes = require('./routes/pedidos_online');
const reportesRoutes = require('./routes/reportes');
const usuariosRoutes = require('./routes/usuarios');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'grifos_center_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 8 // 8 horas
    }
  })
);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api', authRoutes);
app.use('/api/productos', productosRoutes);
app.use('/api/carrito', carritoRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/inventario', inventarioRoutes);
app.use('/api/ordenes', ordenesCompraRoutes);
app.use('/api/pedidos-online', pedidosOnlineRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/usuarios', usuariosRoutes);

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'conectado' });
  } catch (err) {
    res.status(500).json({ ok: false, db: 'desconectado', error: err.message });
  }
});

app.use(errorHandler);

app.listen(PORT, async () => {
  console.log(`Grifos Center escuchando en http://localhost:${PORT}`);
  try {
    await pool.query('SELECT 1');
    console.log('Conexion a MySQL exitosa.');
  } catch (err) {
    console.error('No se pudo conectar a MySQL. Verifique que el servicio MySQL de XAMPP este activo.');
    console.error(err.message);
  }
});
