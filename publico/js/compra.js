const selectId = document.getElementById('selectId');
const inputDescripcion = document.getElementById('inputDescripcion');
const inputCantidad = document.getElementById('inputCantidad');
const inputPrecio = document.getElementById('inputPrecio');
const formCompra = document.getElementById('formCompra');
const btnLimpiar = document.getElementById('btnLimpiar');
const btnVaciarCarrito = document.getElementById('btnVaciarCarrito');
const btnRegistrarCompra = document.getElementById('btnRegistrarCompra');
const mensajeCompra = document.getElementById('mensajeCompra');
const cuerpoCompra = document.getElementById('cuerpoCompra');
const totalCompra = document.getElementById('totalCompra');

let catalogoLocal = [];
let itemsActualesCarrito = [];

async function cargarCatalogo() {
  try {
    const resp = await fetch('/api/productos');
    if (!resp.ok) throw new Error('No se pudo cargar el catálogo');
    catalogoLocal = await resp.json();

    selectId.innerHTML = '<option value="">-- Selecciona un código --</option>';
    catalogoLocal.forEach((prod) => {
      const opt = document.createElement('option');
      opt.value = prod.id;
      opt.textContent = `${prod.id} - ${prod.descripcion}`;
      selectId.appendChild(opt);
    });
  } catch (err) {
    mensajeCompra.textContent = `Error al cargar productos: ${err.message}`;
  }
}

async function listarComprasGet() {
  try {
    const resp = await fetch('/api/compras');
    if (!resp.ok) throw new Error('Error al consultar compras');
    const data = await resp.json();
    itemsActualesCarrito = Array.isArray(data.items) ? data.items : [];

    cuerpoCompra.innerHTML = '';
    let acumuladorTotal = 0;

    itemsActualesCarrito.forEach((fila, indice) => {
      const subtotal = Number(fila.cantidad) * Number(fila.precio);
      acumuladorTotal += subtotal;

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${indice + 1}</td>
        <td>${fila.id}</td>
        <td>${fila.descripcion}</td>
        <td>${fila.cantidad}</td>
        <td>${Number(fila.precio).toFixed(2)}</td>
        <td>${subtotal.toFixed(2)}</td>
      `;
      cuerpoCompra.appendChild(tr);
    });

    totalCompra.textContent = acumuladorTotal.toFixed(2);
  } catch (err) {
    mensajeCompra.textContent = err.message;
  }
}

selectId.addEventListener('change', () => {
  const seleccionado = catalogoLocal.find((p) => p.id === selectId.value);
  if (seleccionado) {
    inputDescripcion.value = seleccionado.descripcion;
    inputPrecio.value = seleccionado.precio;
  } else {
    inputDescripcion.value = '';
    inputPrecio.value = '';
  }
});

formCompra.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = selectId.value.trim();
  const cantidad = Number(inputCantidad.value);

  if (!id || Number.isNaN(cantidad) || cantidad <= 0) {
    mensajeCompra.textContent = 'Selecciona un código válido y una cantidad mayor a 0.';
    return;
  }

  try {
    const resp = await fetch('/api/compras', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, cantidad })
    });
    const resultado = await resp.json();

    if (!resp.ok) {
      mensajeCompra.textContent = resultado.error || 'No se pudo añadir el ítem.';
      return;
    }

    mensajeCompra.textContent = 'Ítem añadido correctamente al carrito.';
    await listarComprasGet();
  } catch (err) {
    mensajeCompra.textContent = `Error de red: ${err.message}`;
  }
});

btnLimpiar.addEventListener('click', () => {
  formCompra.reset();
  inputDescripcion.value = '';
  inputPrecio.value = '';
  mensajeCompra.textContent = '';
});

if (btnVaciarCarrito) {
  btnVaciarCarrito.addEventListener('click', async () => {
    try {
      const resp = await fetch('/api/compras', { method: 'DELETE' });
      if (!resp.ok) throw new Error('No se pudo vaciar el carrito');
      mensajeCompra.textContent = 'Carrito de compras vaciado.';
      await listarComprasGet();
    } catch (err) {
      mensajeCompra.textContent = `Error al vaciar carrito: ${err.message}`;
    }
  });
}

if (btnRegistrarCompra) {
  btnRegistrarCompra.addEventListener('click', async () => {
    if (!itemsActualesCarrito.length) {
      mensajeCompra.textContent = 'El carrito está vacío; añade al menos un ítem antes de registrar.';
      return;
    }

    try {
      const resp = await fetch('/api/compras/confirmar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cliente: 'Cliente Ejemplo' })
      });
      const data = await resp.json();
      if (!resp.ok) {
        mensajeCompra.textContent = data.error || 'No se pudo registrar la compra.';
        return;
      }

      mensajeCompra.innerHTML = `Compra registrada en el sistema (Total: <strong>S/ ${Number(data.total).toFixed(2)}</strong>). <a href="/pedidos.html" class="ms-2 fw-bold">Ir a Reservar Cita</a>`;
      await listarComprasGet();
    } catch (err) {
      mensajeCompra.textContent = `Error al registrar compra: ${err.message}`;
    }
  });
}

cargarCatalogo();
listarComprasGet();