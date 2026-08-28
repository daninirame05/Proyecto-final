const ICONOS_CATEGORIA_CARRITO = '🛠️';

async function cargarCarrito() {
  const contenedor = document.getElementById('lista-carrito');
  try {
    const { items, total } = await api.get('/api/carrito');

    if (items.length === 0) {
      contenedor.innerHTML = '<div class="vacio"><div class="icono">🛒</div>Tu carrito esta vacio.<br><a href="/catalogo.html">Ir al catalogo</a></div>';
      document.getElementById('resumen-subtotal').textContent = formatearMoneda(0);
      document.getElementById('resumen-total').textContent = formatearMoneda(0);
      return;
    }

    contenedor.innerHTML = items.map((item) => `
      <div class="item-carrito" data-item="${item.id}">
        <div class="imagen-mini">${ICONOS_CATEGORIA_CARRITO}</div>
        <div class="detalle">
          <strong>${escaparHtml(item.nombre)}</strong><br>
          <span style="color:var(--gris-500); font-size:.85rem;">${formatearMoneda(item.precio)} c/u</span>
        </div>
        <div class="cantidad-control">
          <button class="btn btn-secondary btn-sm" data-restar>-</button>
          <input type="number" min="1" max="${item.stock}" value="${item.cantidad}" data-cantidad>
          <button class="btn btn-secondary btn-sm" data-sumar>+</button>
        </div>
        <div style="width:100px; text-align:right; font-weight:700;">${formatearMoneda(item.subtotal)}</div>
        <button class="btn btn-danger btn-sm" data-eliminar>Quitar</button>
      </div>
    `).join('');

    document.getElementById('resumen-subtotal').textContent = formatearMoneda(total);
    document.getElementById('resumen-total').textContent = formatearMoneda(total);

    contenedor.querySelectorAll('[data-item]').forEach((fila) => {
      const id = fila.getAttribute('data-item');
      const input = fila.querySelector('[data-cantidad]');

      fila.querySelector('[data-sumar]').addEventListener('click', () => {
        const max = Number(input.max);
        if (Number(input.value) < max) actualizarCantidad(id, Number(input.value) + 1);
      });
      fila.querySelector('[data-restar]').addEventListener('click', () => {
        if (Number(input.value) > 1) actualizarCantidad(id, Number(input.value) - 1);
      });
      input.addEventListener('change', () => {
        const valor = Math.max(1, Math.min(Number(input.max), Number(input.value) || 1));
        actualizarCantidad(id, valor);
      });
      fila.querySelector('[data-eliminar]').addEventListener('click', () => eliminarItem(id));
    });
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

async function actualizarCantidad(id, cantidad) {
  try {
    await api.put(`/api/carrito/${id}`, { cantidad });
    await cargarCarrito();
    actualizarBadgeCarrito();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

async function eliminarItem(id) {
  try {
    await api.delete(`/api/carrito/${id}`);
    mostrarToast('Producto eliminado del carrito', 'info');
    await cargarCarrito();
    actualizarBadgeCarrito();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

document.getElementById('btn-finalizar').addEventListener('click', async () => {
  const boton = document.getElementById('btn-finalizar');
  const direccion_envio = document.getElementById('direccion-envio').value.trim();
  const codigo_descuento = document.getElementById('codigo-descuento').value.trim();
  const notas = document.getElementById('notas-pedido').value.trim();

  boton.disabled = true;
  boton.textContent = 'Procesando...';
  try {
    const resultado = await api.post('/api/carrito/checkout', { direccion_envio, codigo_descuento, notas });
    mostrarToast(`Pedido #${resultado.pedido_id} confirmado. Total: ${formatearMoneda(resultado.total)}`, 'exito');
    setTimeout(() => { window.location.href = '/dashboard_cliente.html'; }, 1200);
  } catch (err) {
    mostrarToast(err.message, 'error');
    boton.disabled = false;
    boton.textContent = 'Finalizar compra';
  }
});

(async () => {
  const user = await requerirSesion(['cliente']);
  if (!user) return;
  actualizarBadgeCarrito();
  await cargarCarrito();
})();
