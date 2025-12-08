// =======================================================
//  SERVER PRINCIPAL - UNIFICADO
// =======================================================
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path');

// Abrir navegador automáticamente
const { default: open } = require('open');

// Controladores de Login / Registro
const { loginPersonal, registerPersonal } = require('./src/controllers/authController');

// Conexión a MySQL
const pool = require('./src/config/db');

const app = express();
const PORT = process.env.PORT || 5000;

// =======================================================
//  MIDDELEWARES
// =======================================================
app.use(cors());
app.use(express.json());

// Servir archivos estáticos (CSS, JS, imágenes)
app.use(express.static(path.join(__dirname, 'public')));

// =======================================================
//  TEST DE CONEXIÓN A LA BD
// =======================================================
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log(`MySQL conectado correctamente → BD: ${connection.config.database}`);
    connection.release();
  } catch (err) {
    console.error('Error conectando a MySQL:', err.message);
    process.exit(1);
  }
})();

// =======================================================
//  RUTAS PRINCIPALES
// =======================================================

// Ruta root
app.get('/', (req, res) => {
  res.json({
    message: 'API Multiconsultorio funcionando',
    fecha: new Date().toLocaleString('es-BO')
  });
});

// =======================================================
//  RUTAS UNIFICADAS DE AUTENTICACIÓN
// =======================================================

// POST - Login
app.post('/api/login', loginPersonal);

// POST - Registro
app.post('/api/registro', registerPersonal);

// =======================================================
//  SERVIR EL HTML DE LOGIN
// =======================================================
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'paginas', 'login.html'));
});

// =======================================================
//  HEALTH CHECK
// =======================================================
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    env: process.env.NODE_ENV || 'development',
    now: new Date().toISOString()
  });
});

// =======================================================
//  404 - Rutas no encontradas
// =======================================================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Recurso no encontrado'
  });
});

// =======================================================
//  MANEJADOR GENERAL DE ERRORES
// =======================================================
app.use((err, req, res, next) => {
  console.error('ERROR:', err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor'
  });
});

// =======================================================
//  INICIAR SERVIDOR
// =======================================================
app.listen(PORT, () => {
  console.log('=====================================');
  console.log(`Servidor iniciado en http://localhost:${PORT}`);
  console.log('=====================================');

  // Abrir navegador automáticamente en /login
  open(`http://localhost:${PORT}/login`);
});
