(async () => {
  const user = await requerirSesion(['vendedor', 'admin']);
  if (!user) return;
  iniciarPollingNotificaciones();

  try {
    const resumen = await api.get('/api/reportes/resumen');
    document.getElementById('rep-ingresos').textContent = formatearMoneda(resumen.total_ingresos);
    document.getElementById('rep-pedidos').textContent = resumen.total_pedidos;
    document.getElementById('rep-stock-bajo').textContent = resumen.productos_stock_bajo;

    const ventas = await api.get('/api/reportes/ventas');
    const tbodyVentas = document.getElementById('tabla-ventas');
    tbodyVentas.innerHTML = ventas.length === 0
      ? '<tr><td colspan="3" class="vacio">Sin datos de ventas todavia.</td></tr>'
      : ventas.map((v) => `
          <tr>
            <td>${new Date(v.fecha).toLocaleDateString('es-CO')}</td>
            <td>${v.pedidos}</td>
            <td>${formatearMoneda(v.ingresos)}</td>
          </tr>
        `).join('');

    const masVendidos = await api.get('/api/reportes/productos-mas-vendidos');
    const tbodyVendidos = document.getElementById('tabla-mas-vendidos');
    tbodyVendidos.innerHTML = masVendidos.length === 0
      ? '<tr><td colspan="4" class="vacio">Sin ventas registradas todavia.</td></tr>'
      : masVendidos.map((p) => `
          <tr>
            <td>${escaparHtml(p.nombre)}</td>
            <td>${escaparHtml(p.categoria)}</td>
            <td>${p.unidades_vendidas}</td>
            <td>${formatearMoneda(p.ingresos)}</td>
          </tr>
        `).join('');
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
})();
