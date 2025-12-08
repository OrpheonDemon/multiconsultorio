const express = require('express');
const { loginPersonal, registerPersonal } = require('../../../src/controllers/authController');

const router = express.Router();

// POST - Login
router.post('/login', loginPersonal);

// POST - Registro
router.post('/registro', registerPersonal);

module.exports = router;