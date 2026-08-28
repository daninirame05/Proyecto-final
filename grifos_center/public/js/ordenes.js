let productosDisponibles = [];
let contadorItems = 0;

function filaItemOrden() {
  contadorItems++;
  const opciones = productosDisponibles.map((p) => `<option value="${p.id}" data-precio="${p.precio}">${escaparHtml(p.nombre)}</option>`).join('');
  return `
    <div class="fila-campos" data-fila-item="${contadorItems}" style="align-items:flex-end;">
      <div class="campo" style="flex:2;">
        <label>Producto</label>
        <select data-item-producto>${opciones}</select>
      </div>
      <div class="campo">
        <label>Cantidad</label>
        <input type="number" min="1" value="1" data-item-cantidad>
      </div>
      <div class="campo">
        <label>Precio unitario</label>
        <input type="number" min="0" step="100" data-item-precio>
      </div>
      <button type="button" class="btn btn-danger btn-sm" data-quitar-item style="margin-bottom:1rem;">&times;</button>
    </div>
  `;
}

function recalcularTotalOrden() {
  let total = 0;
  document.querySelectorAll('[data-fila-item]').forEach((fila) => {
    const cantidad = Number(fila.querySelector('[data-item-cantidad]').value) || 0;
    const precio = Number(fila.querySelector('[data-item-precio]').value) || 0;
    total += cantidad * precio;
  });
  document.getElementById('orden-total').textContent = formatearMoneda(total);
}

function agregarFilaItem() {
  const contenedor = document.getElementById('items-orden');
  contenedor.insertAdjacentHTML('beforeend', filaItemOrden());
  const fila = contenedor.lastElementChild;

  const select = fila.querySelector('[data-item-producto]');
  const inputPrecio = fila.querySelector('[data-item-precio]');
  inputPrecio.value = select.selectedOptions[0]?.dataset.precio || 0;

  select.addEventListener('change', () => {
    inputPrecio.value = select.selectedOptions[0]?.dataset.precio || 0;
    recalcularTotalOrden();
  });
  fila.querySelector('[data-item-cantidad]').addEventListener('input', recalcularTotalOrden);
  inputPrecio.addEventListener('input', recalcularTotalOrden);
  fila.querySelector('[data-quitar-item]').addEventListener('click', () => {
    fila.remove();
    recalcularTotalOrden();
  });

  recalcularTotalOrden();
}

document.getElementById('btn-agregar-item').addEventListener('click', agregarFilaItem);
document.getElementById('btn-nueva-orden').addEventListener('click', () => {
  document.getElementById('form-orden').reset();
  document.getElementById('items-orden').innerHTML = '';
  agregarFilaItem();
  document.getElementById('modal-orden').classList.remove('oculto');
});
document.getElementById('modal-orden-cerrar').addEventListener('click', () => {
  document.getElementById('modal-orden').classList.add('oculto');
});

document.getElementById('form-orden').addEventListener('submit', async (e) => {
  e.preventDefault();
  const items = Array.from(document.querySelectorAll('[data-fila-item]')).map((fila) => ({
    producto_id: Number(fila.querySelector('[data-item-producto]').value),
    cantidad: Number(fila.querySelector('[data-item-cantidad]').value),
    precio_unitario: Number(fila.querySelector('[data-item-precio]').value)
  }));

  if (items.length === 0) {
    mostrarToast('Agregue al menos un producto a la orden.', 'error');
    return;
  }

  try {
    await api.post('/api/ordenes', {
      proveedor: document.getElementById('orden-proveedor').value.trim(),
      items
    });
    mostrarToast('Orden de compra creada', 'exito');
    document.getElementById('modal-orden').classList.add('oculto');
    cargarOrdenes();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
});

async function cambiarEstadoOrden(id, estado) {
  try {
    await api.put(`/api/ordenes/${id}`, { estado });
    mostrarToast(`Orden #${id} actualizada a "${textoEstado(estado)}"`, 'exito');
    cargarOrdenes();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

async function eliminarOrden(id) {
  try {
    await api.delete(`/api/ordenes/${id}`);
    mostrarToast('Orden eliminada', 'info');
    cargarOrdenes();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

function botonesAccionOrden(orden) {
  const botones = [];
  if (orden.estado === 'pendiente') {
    botones.push(`<button class="btn btn-secondary btn-sm" data-accion="aprobada">Aprobar</button>`);
    botones.push(`<button class="btn btn-danger btn-sm" data-accion="eliminar">Eliminar</button>`);
  }
  if (orden.estado === 'aprobada') {
    botones.push(`<button class="btn btn-success btn-sm" data-accion="recibida">Marcar recibida</button>`);
  }
  if (orden.estado !== 'cancelada' && orden.estado !== 'recibida') {
    botones.push(`<button class="btn btn-secondary btn-sm" data-accion="cancelada">Cancelar</button>`);
  }
  return botones.join(' ');
}

async function cargarOrdenes() {
  const tbody = document.getElementById('tabla-ordenes');
  try {
    const ordenes = await api.get('/api/ordenes');
    if (ordenes.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="vacio">No hay ordenes de compra registradas.</td></tr>';
      return;
    }

    tbody.innerHTML = ordenes.map((o) => `
      <tr>
        <td>#${o.id}</td>
        <td>${escaparHtml(o.proveedor)}</td>
        <td>${formatearMoneda(o.total)}</td>
        <td>${badgeEstado(o.estado)}</td>
        <td>${formatearFecha(o.fecha_orden)}</td>
        <td data-acciones="${o.id}">${botonesAccionOrden(o)}</td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-acciones]').forEach((celda) => {
      const id = celda.getAttribute('data-acciones');
      celda.querySelectorAll('[data-accion]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const accion = btn.getAttribute('data-accion');
          if (accion === 'eliminar') eliminarOrden(id);
          else cambiarEstadoOrden(id, accion);
        });
      });
    });
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

(async () => {
  const user = await requerirSesion(['vendedor', 'admin']);
  if (!user) return;
  iniciarPollingNotificaciones();

  try {
    productosDisponibles = await api.get('/api/productos');
  } catch (err) {
    mostrarToast(err.message, 'error');
  }

  await cargarOrdenes();
})();
