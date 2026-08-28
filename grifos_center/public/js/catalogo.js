const ICONOS_CATEGORIA = {
  Grifos: '🚰',
  Duchas: '🚿',
  Fontaneria: '🔧',
  Sanitarios: '🚽'
};

let productosCache = [];

async function cargarCategorias() {
  const select = document.getElementById('filtro-categoria');
  try {
    const categorias = await api.get('/api/productos/categorias');
    categorias.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      select.appendChild(opt);
    });
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

function renderizarProductos(productos) {
  const grid = document.getElementById('grid-productos');
  if (productos.length === 0) {
    grid.innerHTML = '<div class="vacio"><div class="icono">🔍</div>No se encontraron productos.</div>';
    return;
  }

  grid.innerHTML = productos.map((p) => `
    <div class="tarjeta-producto">
      <div class="imagen">${ICONOS_CATEGORIA[p.categoria] || '🛠️'}</div>
      <div class="info">
        <div class="categoria">${escaparHtml(p.categoria)}</div>
        <h3>${escaparHtml(p.nombre)}</h3>
        <div class="descripcion">${escaparHtml(p.descripcion || '')}</div>
        <div class="precio">${formatearMoneda(p.precio)}</div>
        <div class="stock-info">${p.stock > 0 ? `${p.stock} unidades disponibles` : 'Sin stock'}</div>
        <button class="btn btn-primary btn-block" data-agregar="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
          ${p.stock <= 0 ? 'Agotado' : 'Agregar al carrito'}
        </button>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('[data-agregar]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-agregar');
      btn.disabled = true;
      try {
        await api.post('/api/carrito', { producto_id: Number(id), cantidad: 1 });
        mostrarToast('Producto agregado al carrito', 'exito');
        actualizarBadgeCarrito();
      } catch (err) {
        mostrarToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });
}

async function cargarProductos() {
  const categoria = document.getElementById('filtro-categoria').value;
  const buscar = document.getElementById('filtro-buscar').value.trim();

  const params = new URLSearchParams();
  if (categoria) params.set('categoria', categoria);
  if (buscar) params.set('buscar', buscar);

  try {
    productosCache = await api.get(`/api/productos?${params.toString()}`);
    renderizarProductos(productosCache);
  } catch (err) {
    mostrarToast(err.message, 'error');
  }
}

let temporizadorBusqueda = null;

(async () => {
  const user = await requerirSesion(['cliente']);
  if (!user) return;
  actualizarBadgeCarrito();

  await cargarCategorias();
  await cargarProductos();

  document.getElementById('filtro-categoria').addEventListener('change', cargarProductos);
  document.getElementById('filtro-buscar').addEventListener('input', () => {
    clearTimeout(temporizadorBusqueda);
    temporizadorBusqueda = setTimeout(cargarProductos, 350);
  });
})();
