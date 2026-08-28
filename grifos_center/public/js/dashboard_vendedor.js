(async () => {
  const user = await requerirSesion(['vendedor', 'admin']);
  if (!user) return;
  iniciarPollingNotificaciones();

  try {
    const resumen = await api.get('/api/reportes/resumen');
    document.getElementById('stat-ingresos').textContent = formatearMoneda(resumen.total_ingresos);
    document.getElementById('stat-pedidos').textContent = resumen.total_pedidos;
    document.getElementById('stat-pendientes').textContent = resumen.pedidos_pendientes;
    document.getElementById('stat-productos').textContent = resumen.total_productos;
    document.getElementById('stat-stock-bajo').textContent = resumen.productos_stock_bajo;

    const stockBajo = await api.get('/api/reportes/inventario-bajo');
    const tbody = document.getElementById('tabla-stock-bajo');
    if (stockBajo.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="vacio">Todos los productos tienen stock suficiente.</td></tr>';
    } else {
      tbody.innerHTML = stockBajo.map((p) => `
        <tr>
          <td>${escaparHtml(p.nombre)}</td>
          <td>${escaparHtml(p.categoria)}</td>
          <td><span class="badge badge-bajo">${p.cantidad}</span></td>
          <td>${p.stock_minimo}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
})();
