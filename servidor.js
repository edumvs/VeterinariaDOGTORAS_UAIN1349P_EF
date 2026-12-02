const express = require('express');
const fs = require('node:fs/promises');
const path = require('node:path');

const app = express();
const PUERTO = 3000;
const CARPETA_PUBLICA = path.join(__dirname, 'publico');
const ARCHIVO_CITAS = path.join(__dirname, 'datos', 'citas.json');

const productos = [
  { id: 'P1', descripcion: 'Consulta General Veterinaria', precio: 50 },
  { id: 'P2', descripcion: 'Vacunación Canina/Felina', precio: 70 },
  { id: 'P3', descripcion: 'Baño y Peluquería', precio: 60 },
  { id: 'P4', descripcion: 'Desparasitación y Snack', precio: 25 }
];

let carritoCompras = [];

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(CARPETA_PUBLICA));

async function leerCitas() {
  try {
    const raw = await fs.readFile(ARCHIVO_CITAS, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function guardarCitas(citas) {
  await fs.mkdir(path.dirname(ARCHIVO_CITAS), { recursive: true });
  await fs.writeFile(ARCHIVO_CITAS, JSON.stringify(citas, null, 2), 'utf-8');
}

app.get('/compra', (req, res) => {
  res.sendFile(path.join(CARPETA_PUBLICA, 'compra.html'));
});

app.get('/api/productos', (req, res) => {
  res.status(200).json(productos);
});

app.get('/api/compras', (req, res) => {
  const total = carritoCompras.reduce(
    (acc, item) => acc + Number(item.cantidad) * Number(item.precio),
    0
  );
  res.status(200).json({ items: carritoCompras, total });
});

app.post('/api/compras', (req, res) => {
  const { id, cantidad } = req.body || {};
  const cantNum = Number(cantidad);
  const prod = productos.find((p) => p.id === id);

  if (!prod || !Number.isFinite(cantNum) || cantNum <= 0) {
    return res.status(400).json({ error: 'Datos inválidos: verifique código y cantidad mayor a 0.' });
  }

  const subtotal = Number((cantNum * prod.precio).toFixed(2));
  const nuevoItem = {
    item: carritoCompras.length + 1,
    id: prod.id,
    descripcion: prod.descripcion,
    cantidad: cantNum,
    precio: prod.precio,
    subtotal
  };
  carritoCompras.push(nuevoItem);
  return res.status(201).json(nuevoItem);
});

app.delete('/api/compras', (req, res) => {
  carritoCompras = [];
  return res.status(200).json({ mensaje: 'Carrito vaciado.', items: [], total: 0 });
});

app.post('/api/compras/confirmar', async (req, res) => {
  if (!Array.isArray(carritoCompras) || carritoCompras.length === 0) {
    return res.status(400).json({ error: 'El carrito está vacío; añade al menos un ítem.' });
  }

  const total = Number(
    carritoCompras
      .reduce((acc, item) => acc + Number(item.cantidad) * Number(item.precio), 0)
      .toFixed(2)
  );

  const registroCompra = {
    tipo: 'compra',
    fechaRegistro: new Date().toISOString(),
    cliente: req.body && req.body.cliente ? String(req.body.cliente) : 'Cliente Ejemplo',
    items: [...carritoCompras],
    total
  };

  const registros = await leerCitas();
  registros.push(registroCompra);
  await guardarCitas(registros);

  carritoCompras = [];
  return res.status(201).json(registroCompra);
});

app.get('/api/citas', async (req, res) => {
  const citas = await leerCitas();
  res.status(200).json(citas);
});

app.get('/api/citas/:id', async (req, res) => {
  const citas = await leerCitas();
  const encontrada = citas.find((c) => String(c.id) === String(req.params.id));
  if (!encontrada) {
    return res.status(404).json({ error: 'Cita no encontrada.' });
  }
  return res.status(200).json(encontrada);
});

app.post('/api/citas', async (req, res) => {
  const body = req.body || {};
  const duenoValor = body.dueno ?? body['dueño'] ?? '';
  const { celular, mascota, servicio, fecha, hora, consentimiento } = body;

  if (!duenoValor || !celular || !mascota || !servicio || !fecha || !hora || consentimiento !== true) {
    return res.status(400).json({
      error: 'Faltan campos obligatorios o debe aceptar el consentimiento de privacidad (Ley N.° 29733).'
    });
  }

  const citas = await leerCitas();
  const nuevaCita = {
    id: citas.length + 1,
    dueno: String(duenoValor).trim(),
    celular: String(celular).trim(),
    mascota: String(mascota).trim(),
    servicio: String(servicio).trim(),
    fecha: String(fecha).trim(),
    hora: String(hora).trim(),
    consentimiento: true
  };

  citas.push(nuevaCita);
  await guardarCitas(citas);
  return res.status(201).json(nuevaCita);
});

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Recurso no encontrado.' });
  }
  return res.status(404).sendFile(path.join(CARPETA_PUBLICA, '404.html'));
});

app.listen(PUERTO, () => {
  console.log(`Servidor DOGTORAS activo en http://localhost:${PUERTO}`);
});