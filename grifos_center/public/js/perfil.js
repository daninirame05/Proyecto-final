(async () => {
  const user = await requerirSesion(null);
  if (!user) return;

  const linkVolver = document.getElementById('link-volver');
  linkVolver.href = user.rol === 'cliente' ? '/dashboard_cliente.html' : '/dashboard_vendedor.html';

  try {
    const datos = await api.get('/api/usuarios/perfil');
    document.getElementById('perfil-nombre').value = datos.nombre;
    document.getElementById('perfil-email').value = datos.email;
    document.getElementById('perfil-rol').value = datos.rol;
    document.getElementById('perfil-telefono').value = datos.telefono || '';
    document.getElementById('perfil-direccion').value = datos.direccion || '';
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
})();

document.getElementById('form-perfil').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alerta = document.getElementById('alerta-perfil');
  alerta.classList.add('oculto');

  try {
    await api.put('/api/usuarios/perfil', {
      nombre: document.getElementById('perfil-nombre').value.trim(),
      telefono: document.getElementById('perfil-telefono').value.trim(),
      direccion: document.getElementById('perfil-direccion').value.trim()
    });
    alerta.textContent = 'Perfil actualizado correctamente.';
    alerta.classList.remove('oculto');
    mostrarToast('Perfil actualizado', 'exito');
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
});

document.getElementById('form-password').addEventListener('submit', async (e) => {
  e.preventDefault();
  const alerta = document.getElementById('alerta-password');
  alerta.classList.add('oculto');

  const actual = document.getElementById('password-actual').value;
  const nueva = document.getElementById('password-nueva').value;

  try {
    await api.put('/api/password', { actual, nueva });
    mostrarToast('Contrasena actualizada correctamente', 'exito');
    document.getElementById('form-password').reset();
  } catch (err) {
    alerta.textContent = err.message;
    alerta.classList.remove('oculto');
  }
});
