/* Login / registro - index.html */

const tabLogin = document.getElementById('tab-login');
const tabRegistro = document.getElementById('tab-registro');
const formLogin = document.getElementById('form-login');
const formRegistro = document.getElementById('form-registro');
const alerta = document.getElementById('alerta');

function mostrarError(mensaje) {
  alerta.textContent = mensaje;
  alerta.classList.remove('oculto');
}

function ocultarError() {
  alerta.classList.add('oculto');
}

tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('activo');
  tabRegistro.classList.remove('activo');
  formLogin.classList.remove('oculto');
  formRegistro.classList.add('oculto');
  ocultarError();
});

tabRegistro.addEventListener('click', () => {
  tabRegistro.classList.add('activo');
  tabLogin.classList.remove('activo');
  formRegistro.classList.remove('oculto');
  formLogin.classList.add('oculto');
  ocultarError();
});

function redirigirSegunRol(rol) {
  if (rol === 'cliente') {
    window.location.href = '/dashboard_cliente.html';
  } else {
    window.location.href = '/dashboard_vendedor.html';
  }
}

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarError();
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  try {
    const { user } = await api.post('/api/login', { email, password });
    redirigirSegunRol(user.rol);
  } catch (err) {
    mostrarError(err.message);
  }
});

formRegistro.addEventListener('submit', async (e) => {
  e.preventDefault();
  ocultarError();
  const nombre = document.getElementById('reg-nombre').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const telefono = document.getElementById('reg-telefono').value.trim();
  const direccion = document.getElementById('reg-direccion').value.trim();
  const password = document.getElementById('reg-password').value;

  try {
    const { user } = await api.post('/api/registro', { nombre, email, telefono, direccion, password });
    redirigirSegunRol(user.rol);
  } catch (err) {
    mostrarError(err.message);
  }
});

// Si ya hay sesion activa, redirigir directamente al panel correspondiente
(async () => {
  try {
    const { user } = await api.get('/api/session');
    redirigirSegunRol(user.rol);
  } catch (e) {
    /* no hay sesion, permanecer en login */
  }
})();
