-- =====================================================
-- Grifos Center - Esquema de base de datos + datos de prueba
-- Importar en phpMyAdmin (MySQL / XAMPP)
-- =====================================================

CREATE DATABASE IF NOT EXISTS grifos_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE grifos_center;

-- ---------------------------------------------------
-- usuarios
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  rol ENUM('admin','vendedor','cliente') NOT NULL DEFAULT 'cliente',
  telefono VARCHAR(30) DEFAULT NULL,
  direccion VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- productos
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT,
  categoria VARCHAR(80) NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  imagen_url VARCHAR(255) DEFAULT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- carrito_items
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS carrito_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_usuario_producto (usuario_id, producto_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- descuentos
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS descuentos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  codigo VARCHAR(40) NOT NULL UNIQUE,
  porcentaje DECIMAL(5,2) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  fecha_expiracion DATE DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- pedidos (pedidos confirmados / pedidos en linea)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  descuento_id INT DEFAULT NULL,
  estado ENUM('pendiente','confirmado','en_preparacion','enviado','entregado','cancelado') NOT NULL DEFAULT 'pendiente',
  direccion_envio VARCHAR(255) DEFAULT NULL,
  notas VARCHAR(255) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (descuento_id) REFERENCES descuentos(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- detalle_pedidos
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS detalle_pedidos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pedido_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- inventario_bodega
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS inventario_bodega (
  id INT AUTO_INCREMENT PRIMARY KEY,
  producto_id INT NOT NULL UNIQUE,
  cantidad INT NOT NULL DEFAULT 0,
  ubicacion VARCHAR(80) DEFAULT NULL,
  stock_minimo INT NOT NULL DEFAULT 5,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- ordenes_compra (a proveedores)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS ordenes_compra (
  id INT AUTO_INCREMENT PRIMARY KEY,
  proveedor VARCHAR(150) NOT NULL,
  estado ENUM('pendiente','aprobada','recibida','cancelada') NOT NULL DEFAULT 'pendiente',
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  creado_por INT DEFAULT NULL,
  fecha_orden DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_recepcion DATETIME DEFAULT NULL,
  FOREIGN KEY (creado_por) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- detalle_ordenes_compra
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS detalle_ordenes_compra (
  id INT AUTO_INCREMENT PRIMARY KEY,
  orden_id INT NOT NULL,
  producto_id INT NOT NULL,
  cantidad INT NOT NULL,
  precio_unitario DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (orden_id) REFERENCES ordenes_compra(id) ON DELETE CASCADE,
  FOREIGN KEY (producto_id) REFERENCES productos(id)
) ENGINE=InnoDB;

-- ---------------------------------------------------
-- notificaciones (para vendedores)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT DEFAULT NULL,
  tipo VARCHAR(50) NOT NULL DEFAULT 'pedido',
  mensaje VARCHAR(255) NOT NULL,
  referencia_id INT DEFAULT NULL,
  leido TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================
-- DATOS DE PRUEBA
-- =====================================================

-- Usuarios de prueba
-- Admin123 / Vendedor123 / Cliente123 (hasheadas con bcrypt)
INSERT INTO usuarios (nombre, email, password, rol, telefono, direccion) VALUES
('Administrador General', 'admin@grifos.com', '$2a$10$AjlO2okYqH7hUfB5i1i9qO4oqWw.yEUMlc3LfmYYzQPQ15BaEcCAi', 'admin', '3000000000', 'Bogota'),
('Carlos Vendedor', 'vendedor@grifos.com', '$2a$10$9BmV59RbgKZP8ZD5g7dPkOoef/knoeCAYpwSd3qPSPxxa1uhWqhNW', 'vendedor', '3111111111', 'Bogota'),
('Maria Cliente', 'cliente@grifos.com', '$2a$10$DJCMxbGGAgI9GaWKtZiXBuOEHfXTqqA92kIeoWAaOr.UncQ82cR4a', 'cliente', '3222222222', 'Calle 10 # 20-30, Bogota');

-- Productos
INSERT INTO productos (nombre, descripcion, categoria, precio, stock, imagen_url) VALUES
('Grifo monomando cocina cromado', 'Grifo monomando para cocina, acabado cromado, cano giratorio 360.', 'Grifos', 89900, 40, '/img/productos/grifo-cocina-1.jpg'),
('Grifo monomando lavamanos', 'Grifo monomando para lavamanos, ahorrador de agua.', 'Grifos', 65900, 60, '/img/productos/grifo-lavamanos-1.jpg'),
('Grifo para ducha termostatico', 'Control termostatico de temperatura, incluye regadera.', 'Grifos', 189900, 25, '/img/productos/grifo-ducha-1.jpg'),
('Ducha telefono con manguera', 'Ducha telefono flexible con manguera de 1.5m acero inoxidable.', 'Duchas', 45900, 80, '/img/productos/ducha-telefono-1.jpg'),
('Panel de ducha con hidromasaje', 'Panel vertical con 6 jets de hidromasaje y regadera superior.', 'Duchas', 459900, 10, '/img/productos/panel-ducha-1.jpg'),
('Regadera cuadrada 20x20 cm', 'Regadera fija cuadrada de acero inoxidable, tipo lluvia.', 'Duchas', 79900, 35, '/img/productos/regadera-1.jpg'),
('Llave de paso 1/2 pulgada', 'Llave de paso de bronce para instalaciones domesticas.', 'Fontaneria', 15900, 150, '/img/productos/llave-paso-1.jpg'),
('Sifon para lavamanos PVC', 'Sifon tipo botella en PVC blanco, facil instalacion.', 'Fontaneria', 12900, 100, '/img/productos/sifon-1.jpg'),
('Flexible de conexion 40cm', 'Manguera flexible trenzada para conexion de agua.', 'Fontaneria', 8900, 200, '/img/productos/flexible-1.jpg'),
('Tanque de sanitario doble descarga', 'Tanque para sanitario con sistema de doble descarga ahorrador.', 'Sanitarios', 129900, 20, '/img/productos/tanque-1.jpg'),
('Sanitario one piece blanco', 'Sanitario de una pieza, ahorrador, incluye asiento.', 'Sanitarios', 389900, 15, '/img/productos/sanitario-1.jpg'),
('Lavamanos de sobreponer ovalado', 'Lavamanos ceramico ovalado para sobreponer, color blanco.', 'Sanitarios', 149900, 18, '/img/productos/lavamanos-1.jpg');

-- Inventario de bodega (igual al stock inicial de productos)
INSERT INTO inventario_bodega (producto_id, cantidad, ubicacion, stock_minimo)
SELECT id, stock, 'Bodega Principal', 10 FROM productos;

-- Descuentos
INSERT INTO descuentos (codigo, porcentaje, activo, fecha_expiracion) VALUES
('BIENVENIDA10', 10.00, 1, '2026-12-31'),
('GRIFOS2026', 15.00, 1, '2026-12-31');

-- Orden de compra de ejemplo
INSERT INTO ordenes_compra (proveedor, estado, total, creado_por, fecha_orden) VALUES
('Distribuidora Hidraulica S.A.S', 'pendiente', 1500000.00, 2, NOW());

INSERT INTO detalle_ordenes_compra (orden_id, producto_id, cantidad, precio_unitario) VALUES
(1, 1, 10, 60000.00),
(1, 3, 5, 120000.00);

-- Pedido de ejemplo del cliente de prueba
INSERT INTO pedidos (usuario_id, total, estado, direccion_envio) VALUES
(3, 155800.00, 'confirmado', 'Calle 10 # 20-30, Bogota');

INSERT INTO detalle_pedidos (pedido_id, producto_id, cantidad, precio_unitario) VALUES
(1, 1, 1, 89900.00),
(1, 4, 1, 45900.00),
(1, 9, 2, 8900.00);

-- Notificacion de ejemplo para el vendedor
INSERT INTO notificaciones (usuario_id, tipo, mensaje, referencia_id) VALUES
(2, 'pedido', 'Nuevo pedido en linea #1 de Maria Cliente', 1);
