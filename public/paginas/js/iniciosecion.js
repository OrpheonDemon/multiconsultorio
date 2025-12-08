// ...existing code...
const API_URL = 'http://localhost:5000/api';

// LOGIN
async function loginUsuario(event) {
  event.preventDefault();
  const correo = document.getElementById('login_correo').value.trim();
  const contrasena = document.getElementById('login_contrasena').value.trim();

  if (!correo || !contrasena) {
    mostrarMensaje('Completa correo y contraseña', 'error');
    return;
  }

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo, contrasena })
    });
    const data = await res.json();

    if (data.success) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      mostrarMensaje(data.message || 'Login correcto', 'success');
      // redirigir por rol
      setTimeout(() => {
        const rol = data.user.id_rol;
        if (rol === 1) window.location.href = '/paginas/menuAdmi.html';
        else if (rol === 2) window.location.href = '/dashboard-ventanilla';
        else if (rol === 3) window.location.href = '/dashboard-medico';
      }, 800);
    } else {
      // Mensaje de confirmación claro si usuario no registrado o contraseña incorrecta
      mostrarMensaje(data.message || 'Error en autenticación', 'error');
    }
  } catch (err) {
    console.error(err);
    mostrarMensaje('Error de conexión', 'error');
  }
}

// REGISTRO
async function registroUsuario(event) {
  event.preventDefault();
  const form = document.getElementById('formularioRegistro');

  const payload = {
    ci: form.querySelector('#reg_ci').value.trim(),
    nombres: form.querySelector('#reg_nombres').value.trim(),
    apellido_paterno: form.querySelector('#reg_apellido_paterno').value.trim(),
    apellido_materno: form.querySelector('#reg_apellido_materno').value.trim() || null,
    id_rol: parseInt(form.querySelector('#reg_id_rol').value),
    fecha_nacimiento: form.querySelector('#reg_fecha_nacimiento').value || null,
    fecha_contratacion: form.querySelector('#reg_fecha_contratacion').value || null,
    domicilio: form.querySelector('#reg_domicilio').value.trim() || null,
    celular: form.querySelector('#reg_celular').value.trim() || null,
    correo: form.querySelector('#reg_correo').value.trim(),
    contrasena: form.querySelector('#reg_contrasena').value,
    foto_perfil: form.querySelector('#reg_foto_perfil').value.trim() || null
  };

  if (!payload.ci || !payload.nombres || !payload.apellido_paterno || !payload.id_rol || !payload.correo || !payload.contrasena) {
    mostrarMensaje('Completa los campos obligatorios', 'error');
    return;
  }

  try {
    const res = await fetch(`${API_URL}/registro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (data.success) {
      mostrarMensaje(data.message || 'Registro correcto', 'success');
      setTimeout(() => {
        form.reset();
        toggleForms();
      }, 1000);
    } else {
      mostrarMensaje(data.message || 'Error en registro', 'error');
    }
  } catch (err) {
    console.error(err);
    mostrarMensaje('Error de conexión', 'error');
  }
}

function logout(){ localStorage.removeItem('token'); localStorage.removeItem('user'); window.location.href = '/login'; }

function mostrarMensaje(msg, tipo) {
  const div = document.createElement('div');
  div.className = `alert alert-${tipo === 'error' ? 'danger' : 'success'}`;
  div.textContent = msg;
  div.style.position = 'fixed';
  div.style.top = '20px';
  div.style.right = '20px';
  div.style.zIndex = 9999;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

// Verificar token en carga
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  if (token) console.log('Token encontrado');
});
// ...existing code...