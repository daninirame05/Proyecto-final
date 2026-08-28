const ESTADOS_PEDIDO = ['pendiente', 'confirmado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'];

function selectorEstado(pedido) {
  const opciones = ESTADOS_PEDIDO.map((e) => `<option value="${e}" ${e === pedido.estado ? 'selected' : ''}>${textoEstado(e)}</option>`).join('');
  return `<select data-cambiar-estado="${pedido.id}">${opciones}</select>`;
}

async function cargarPedidosOnline() {
  const tbody = document.getElementById('tabla-pedidos-online');
  const estado = document.getElementById('filtro-estado').value;
  const params = estado ? `?estado=${estado}` : '';

  try {
    const pedidos = await api.get(`/api/pedidos-online${params}`);
    if (pedidos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="vacio">No hay pedidos en linea.</td></tr>';
      return;
    }

    tbody.innerHTML = pedidos.map((p) => `
      <tr>
        <td>#${p.id}</td>
        <td>${escaparHtml(p.cliente_nombre)}<br><span style="color:var(--gris-500); font-size:.8rem;">${escaparHtml(p.cliente_email)}</span></td>
        <td>${formatearMoneda(p.total)}</td>
        <td>${badgeEstado(p.estado)}</td>
        <td>${formatearFecha(p.created_at)}</td>
        <td>${selectorEstado(p)}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-cambiar-estado]').forEach((select) => {
      select.addEventListener('change', async () => {
        const id = select.getAttribute('data-cambiar-estado');
        try {
          await api.put(`/api/pedidos-online/${id}`, { estado: select.value });
          mostrarToast(`Pedido #${id} actualizado a "${textoEstado(select.value)}"`, 'exito');
          cargarPedidosOnline();
        } catch (err) {
          mostrarToast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

document.getElementById('filtro-estado').addEventListener('change', cargarPedidosOnline);

(async () => {
  const user = await requerirSesion(['vendedor', 'admin']);
  if (!user) return;
  iniciarPollingNotificaciones();
  await cargarPedidosOnline();
  setInterval(cargarPedidosOnline, 20000);
})();
