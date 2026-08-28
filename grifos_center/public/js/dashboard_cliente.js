(async () => {
  const user = await requerirSesion(['cliente']);
  if (!user) return;
  actualizarBadgeCarrito();

  try {
    const pedidos = await api.get('/api/pedidos');

    document.getElementById('stat-pedidos').textContent = pedidos.length;
    const totalGastado = pedidos.reduce((acc, p) => acc + Number(p.total), 0);
    document.getElementById('stat-total').textContent = formatearMoneda(totalGastado);
    document.getElementById('stat-estado').innerHTML = pedidos.length ? badgeEstado(pedidos[0].estado) : '-';

    const tbody = document.getElementById('tabla-pedidos');
    if (pedidos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="vacio">Aun no tienes pedidos. ¡Visita el catalogo!</td></tr>';
      return;
    }

    tbody.innerHTML = pedidos.slice(0, 8).map((p) => `
      <tr>
        <td>#${p.id}</td>
        <td>${formatearFecha(p.created_at)}</td>
        <td>${formatearMoneda(p.total)}</td>
        <td>${badgeEstado(p.estado)}</td>
      </tr>
    `).join('');
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
})();
