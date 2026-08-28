const modalInventario = document.getElementById('modal-inventario');
const modalProducto = document.getElementById('modal-producto');

function abrirModalInventario(item) {
  document.getElementById('modal-titulo').textContent = `Ajustar inventario - ${item.nombre}`;
  document.getElementById('inv-producto-id').value = item.producto_id;
  document.getElementById('inv-cantidad').value = item.cantidad;
  document.getElementById('inv-minimo').value = item.stock_minimo;
  document.getElementById('inv-ubicacion').value = item.ubicacion || '';
  modalInventario.classList.remove('oculto');
}

document.getElementById('modal-cerrar').addEventListener('click', () => modalInventario.classList.add('oculto'));
document.getElementById('modal-producto-cerrar').addEventListener('click', () => modalProducto.classList.add('oculto'));
document.getElementById('btn-nuevo-producto').addEventListener('click', () => modalProducto.classList.remove('oculto'));

async function cargarInventario() {
  const tbody = document.getElementById('tabla-inventario');
  try {
    const items = await api.get('/api/inventario');
    if (items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="vacio">No hay productos registrados.</td></tr>';
      return;
    }

    tbody.innerHTML = items.map((item) => {
      const bajo = item.cantidad <= item.stock_minimo;
      return `
        <tr>
          <td>${escaparHtml(item.nombre)}</td>
          <td>${escaparHtml(item.categoria)}</td>
          <td>${formatearMoneda(item.precio)}</td>
          <td>${item.cantidad}</td>
          <td>${item.stock_minimo}</td>
          <td>${escaparHtml(item.ubicacion || '-')}</td>
          <td><span class="badge ${bajo ? 'badge-bajo' : 'badge-ok'}">${bajo ? 'Stock bajo' : 'OK'}</span></td>
          <td><button class="btn btn-secondary btn-sm" data-editar='${JSON.stringify(item)}'>Ajustar</button></td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-editar]').forEach((btn) => {
      btn.addEventListener('click', () => abrirModalInventario(JSON.parse(btn.getAttribute('data-editar'))));
    });
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

document.getElementById('form-inventario').addEventListener('submit', async (e) => {
  e.preventDefault();
  const productoId = document.getElementById('inv-producto-id').value;
  try {
    await api.put(`/api/inventario/${productoId}`, {
      cantidad: Number(document.getElementById('inv-cantidad').value),
      stock_minimo: Number(document.getElementById('inv-minimo').value),
      ubicacion: document.getElementById('inv-ubicacion').value.trim()
    });
    mostrarToast('Inventario actualizado', 'exito');
    modalInventario.classList.add('oculto');
    cargarInventario();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
});

document.getElementById('form-producto').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api.post('/api/productos', {
      nombre: document.getElementById('prod-nombre').value.trim(),
      descripcion: document.getElementById('prod-descripcion').value.trim(),
      categoria: document.getElementById('prod-categoria').value.trim(),
      precio: Number(document.getElementById('prod-precio').value),
      stock: Number(document.getElementById('prod-stock').value)
    });
    mostrarToast('Producto creado correctamente', 'exito');
    modalProducto.classList.add('oculto');
    document.getElementById('form-producto').reset();
    cargarInventario();
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
});

(async () => {
  const user = await requerirSesion(['vendedor', 'admin']);
  if (!user) return;
  iniciarPollingNotificaciones();
  await cargarInventario();
})();
