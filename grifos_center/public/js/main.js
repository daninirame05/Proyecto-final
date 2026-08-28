/* Funciones globales y helpers de AJAX para Grifos Center */

const api = {
  async _request(metodo, url, body) {
    const opciones = {
      method: metodo,
      headers: { 'Content-Type': 'application/json' }
    };
    if (body !== undefined) opciones.body = JSON.stringify(body);

    const resp = await fetch(url, opciones);
    let data = null;
    try {
      data = await resp.json();
    } catch (e) {
      data = null;
    }

    if (!resp.ok) {
      const mensaje = (data && data.error) || `Error ${resp.status}`;
      throw new Error(mensaje);
    }
    return data;
  },
  get(url) { return this._request('GET', url); },
  post(url, body) { return this._request('POST', url, body ?? {}); },
  put(url, body) { return this._request('PUT', url, body ?? {}); },
  delete(url) { return this._request('DELETE', url); }
};

function formatearMoneda(valor) {
  const numero = Number(valor) || 0;
  return numero.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
}

function formatearFecha(fechaStr) {
  const fecha = new Date(fechaStr);
  if (isNaN(fecha)) return fechaStr;
  return fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });
}

function mostrarToast(mensaje, tipo = 'info') {
  let contenedor = document.getElementById('toast-container');
  if (!contenedor) {
    contenedor = document.createElement('div');
    contenedor.id = 'toast-container';
    document.body.appendChild(contenedor);
  }
  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;
  toast.textContent = mensaje;
  contenedor.appendChild(toast);
  setTimeout(() => toast.remove(), 3800);
}

function escaparHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function textoEstado(estado) {
  const mapa = {
    pendiente: 'Pendiente',
    confirmado: 'Confirmado',
    en_preparacion: 'En preparacion',
    enviado: 'Enviado',
    entregado: 'Entregado',
    cancelado: 'Cancelado',
    aprobada: 'Aprobada',
    recibida: 'Recibida'
  };
  return mapa[estado] || estado;
}

function badgeEstado(estado) {
  return `<span class="badge badge-${estado}">${textoEstado(estado)}</span>`;
}

/**
 * Obtiene la sesion actual; si no hay sesion o el rol no esta permitido, redirige al login.
 * @param {string[]} rolesPermitidos
 */
async function requerirSesion(rolesPermitidos) {
  try {
    const { user } = await api.get('/api/session');
    if (rolesPermitidos && !rolesPermitidos.includes(user.rol)) {
      window.location.href = '/index.html';
      return null;
    }
    pintarUsuarioSidebar(user);
    return user;
  } catch (e) {
    window.location.href = '/index.html';
    return null;
  }
}

function pintarUsuarioSidebar(user) {
  const nombreEl = document.querySelector('[data-usuario-nombre]');
  const rolEl = document.querySelector('[data-usuario-rol]');
  if (nombreEl) nombreEl.textContent = user.nombre;
  if (rolEl) rolEl.textContent = user.rol;
}

function marcarNavActiva() {
  const actual = window.location.pathname.split('/').pop();
  document.querySelectorAll('nav a[href]').forEach((link) => {
    const href = link.getAttribute('href').split('/').pop();
    if (href === actual) link.classList.add('activo');
  });
}

async function actualizarBadgeCarrito() {
  const badge = document.getElementById('carrito-badge');
  if (!badge) return;
  try {
    const { items } = await api.get('/api/carrito');
    const cantidad = items.reduce((acc, i) => acc + i.cantidad, 0);
    badge.textContent = cantidad;
    badge.classList.toggle('oculto', cantidad === 0);
  } catch (e) {
    /* usuario sin sesion de cliente, ignorar */
  }
}

const notificacionesVistas = new Set();

async function revisarNotificaciones(mostrarToasts) {
  const badge = document.getElementById('notif-badge-sidebar');
  try {
    const notificaciones = await api.get('/api/pedidos-online/notificaciones/nuevas');

    if (mostrarToasts) {
      notificaciones.forEach((n) => {
        if (!notificacionesVistas.has(n.id)) {
          mostrarToast(n.mensaje, 'info');
          notificacionesVistas.add(n.id);
        }
      });
    } else {
      notificaciones.forEach((n) => notificacionesVistas.add(n.id));
    }

    if (badge) {
      badge.textContent = notificaciones.length;
      badge.classList.toggle('oculto', notificaciones.length === 0);
    }
  } catch (e) {
    /* usuario sin permisos de vendedor, ignorar */
  }
}

/** Inicia el polling de notificaciones de pedidos cada 20 segundos (FRQ-0022). */
function iniciarPollingNotificaciones() {
  revisarNotificaciones(false);
  setInterval(() => revisarNotificaciones(true), 20000);
}

function inicializarLogout() {
  document.querySelectorAll('[data-logout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await api.post('/api/logout');
      } catch (e) {
        /* continuar de todas formas */
      }
      window.location.href = '/index.html';
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  marcarNavActiva();
  inicializarLogout();
});
