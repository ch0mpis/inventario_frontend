const API = 'https://inventario-project-5o0z.onrender.com';
let token = localStorage.getItem('token') || null;

// Si ya hay token guardado, mostrar la app directamente
if (token) mostrarApp();

// ── AUTH ──

async function login() {
  const username = document.getElementById('login-user').value;
  const password = document.getElementById('login-pass').value;

  const res = await fetch(`${API}/api/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });

  if (res.ok) {
    const data = await res.json();
    token = data.access;
    localStorage.setItem('token', token);
    mostrarApp();
  } else {
    document.getElementById('login-error').style.display = 'block';
  }
}

function logout() {
  token = null;
  localStorage.removeItem('token');
  document.getElementById('app').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
}

function mostrarApp() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('app').style.display = 'block';
  cargarEstadisticas();
  cargarProductos();
}

// ── ESTADÍSTICAS ──

async function cargarEstadisticas() {
  const res = await fetch(`${API}/api/estadisticas/`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) return;
  const d = await res.json();
  document.getElementById('stat-productos').textContent = d.total_productos;
  document.getElementById('stat-categorias').textContent = d.total_categorias;
  document.getElementById('stat-caro').textContent = d.producto_mas_caro || '—';
  document.getElementById('stat-barato').textContent = d.producto_mas_barato || '—';
}

// ── PRODUCTOS ──

async function cargarProductos() {
  const res = await fetch(`${API}/api/productos/`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!res.ok) { logout(); return; }

  const data = await res.json();
  const tbody = document.getElementById('tabla-productos');
  const items = data.results || data;

  if (!items.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty-state">No hay productos</td></tr>';
    return;
  }

  tbody.innerHTML = items.map(p => `
    <tr>
      <td style="color:var(--muted);font-family:var(--font-mono);font-size:12px">${p.id}</td>
      <td><strong>${p.nombre}</strong></td>
      <td>${p.marca}</td>
      <td>${p.categoria
        ? `<span class="badge">${p.categoria}</span>`
        : '<span style="color:var(--muted)">—</span>'
      }</td>
      <td style="font-family:var(--font-mono);color:var(--accent)">$${parseFloat(p.precio).toLocaleString()}</td>
      <td>${p.cantidad_min}</td>
      <td>${p.cantidad_max}</td>
      <td>
        <button class="btn-edit" onclick="editarProducto(${p.id})">Editar</button>
        <button class="btn-delete" onclick="eliminarProducto(${p.id})">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

// ── MODAL ──

function openModal(id = null) {
  document.getElementById('modal-title').textContent = id ? 'Editar producto' : 'Nuevo producto';
  document.getElementById('producto-id').value = id || '';
  document.getElementById('modal').classList.add('active');
}

function closeModal() {
  document.getElementById('modal').classList.remove('active');
  ['f-nombre', 'f-descripcion', 'f-marca', 'f-precio', 'f-min', 'f-max'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('producto-id').value = '';
}

async function editarProducto(id) {
  const res = await fetch(`${API}/api/productos/${id}/`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const p = await res.json();
  document.getElementById('f-nombre').value = p.nombre;
  document.getElementById('f-descripcion').value = p.descripcion;
  document.getElementById('f-marca').value = p.marca;
  document.getElementById('f-precio').value = p.precio;
  document.getElementById('f-min').value = p.cantidad_min;
  document.getElementById('f-max').value = p.cantidad_max;
  openModal(id);
}

async function guardarProducto() {
  const id = document.getElementById('producto-id').value;
  const data = {
    nombre: document.getElementById('f-nombre').value,
    descripcion: document.getElementById('f-descripcion').value,
    marca: document.getElementById('f-marca').value,
    precio: document.getElementById('f-precio').value,
    cantidad_min: document.getElementById('f-min').value,
    cantidad_max: document.getElementById('f-max').value,
  };

  const url = id ? `${API}/api/productos/${id}/` : `${API}/api/productos/`;
  const method = id ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });

  if (res.ok) {
    closeModal();
    cargarProductos();
    cargarEstadisticas();
    showToast(id ? 'Producto actualizado' : 'Producto creado');
  } else {
    showToast('Error al guardar', true);
  }
}

async function eliminarProducto(id) {
  if (!confirm('¿Eliminar este producto?')) return;
  const res = await fetch(`${API}/api/productos/${id}/`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (res.ok) {
    cargarProductos();
    cargarEstadisticas();
    showToast('Producto eliminado');
  }
}

// ── TOAST ──

function showToast(msg, error = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show' + (error ? ' error' : '');
  setTimeout(() => t.className = 'toast', 3000);
}

// Enter en login
document.getElementById('login-pass').addEventListener('keydown', e => {
  if (e.key === 'Enter') login();
});
