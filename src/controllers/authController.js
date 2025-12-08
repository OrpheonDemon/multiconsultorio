const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
require('dotenv').config();

// LOGIN - Valida credenciales y genera token
const loginPersonal = async (req, res) => {
  try {
    console.log('>> LOGIN REQUEST BODY:', req.body);
    const { correo, contrasena } = req.body;
    
    if (!correo || !contrasena) {
      return res.status(400).json({ 
        success: false, 
        registered: false, 
        message: 'Correo y contraseña requeridos' 
      });
    }

    const connection = await pool.getConnection();
    console.log('>> Ejecutando SP con correo:', correo);
    
    const [resultSets] = await connection.query(
      'CALL sp_obtener_personal_por_correo(?)', 
      [correo]
    );
    connection.release();

    console.log('>> RAW RESULT SETS:', JSON.stringify(resultSets, null, 2));

    // Extrae filas del resultado
    let rows = [];
    if (resultSets && Array.isArray(resultSets)) {
      for (let i = 0; i < resultSets.length; i++) {
        if (Array.isArray(resultSets[i]) && resultSets[i].length > 0) {
          rows = resultSets[i];
          break;
        }
      }
    }

    console.log('>> ROWS ENCONTRADAS:', rows.length);

    if (rows.length === 0) {
      console.log('>> Usuario no encontrado para correo:', correo);
      return res.status(401).json({ 
        success: false, 
        registered: false, 
        message: 'Usuario no registrado o inactivo' 
      });
    }

    const user = rows[0];
    console.log('>> USUARIO ENCONTRADO:', { 
      id_personal: user.id_personal, 
      correo: user.correo, 
      id_rol: user.id_rol, 
      estado: user.estado,
      tieneContrasena: !!user.contrasena
    });

    // Verificar estado = 1 (activo)
    if (user.estado !== 1) {
      console.log('>> Usuario inactivo, estado:', user.estado);
      return res.status(403).json({ 
        success: false, 
        registered: true, 
        message: 'Usuario inactivo' 
      });
    }

    // Comparar contraseña
    const match = await bcrypt.compare(contrasena, user.contrasena || '');
    console.log('>> CONTRASEÑA VÁLIDA:', match);

    if (!match) {
      console.log('>> Contraseña incorrecta para usuario:', correo);
      return res.status(401).json({ 
        success: false, 
        registered: true, 
        message: 'Contraseña incorrecta' 
      });
    }

    // Generar token JWT con rol
    const token = jwt.sign({
      id_personal: user.id_personal,
      correo: user.correo,
      id_rol: user.id_rol,
      nombres: user.nombres
    }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

    console.log('>> TOKEN GENERADO EXITOSAMENTE');

    return res.json({
      success: true,
      registered: true,
      message: 'Login exitoso',
      token,
      user: {
        id_personal: user.id_personal,
        ci: user.ci,
        nombres: user.nombres,
        apellido_paterno: user.apellido_paterno,
        apellido_materno: user.apellido_materno,
        id_rol: user.id_rol,
        correo: user.correo
      }
    });
  } catch (error) {
    console.error('>> LOGIN ERROR COMPLETO:', error);
    return res.status(500).json({ 
      success: false, 
      registered: false, 
      message: 'Error en el servidor: ' + error.message 
    });
  }
};

// REGISTRO - Registra nuevo personal con contraseña hasheada
const registerPersonal = async (req, res) => {
  try {
    console.log('>> REGISTRO REQUEST BODY:', req.body);
    
    const {
      ci, nombres, apellido_paterno, apellido_materno, id_rol,
      fecha_nacimiento, fecha_contratacion, domicilio, celular,
      correo, contrasena, foto_perfil
    } = req.body;

    // Validar campos requeridos
    if (!ci || !nombres || !apellido_paterno || !id_rol || !correo || !contrasena) {
      return res.status(400).json({ 
        success: false, 
        message: 'Faltan campos requeridos: ci, nombres, apellido_paterno, id_rol, correo, contrasena' 
      });
    }

    // Hashear contraseña
    const hashed = await bcrypt.hash(
      contrasena, 
      parseInt(process.env.BCRYPT_SALT_ROUNDS || '10')
    );
    console.log('>> Contraseña hasheada exitosamente');

    const connection = await pool.getConnection();

    try {
      console.log('>> Ejecutando SP de registro con:', { ci, nombres, correo, id_rol });
      
      // Llamada al procedimiento almacenado
      const [resultSets] = await connection.query(
        'CALL sp_registrar_personal(?,?,?,?,?,?,?,?,?,?,?,?)',
        [
          ci,
          nombres,
          apellido_paterno,
          apellido_materno || null,
          id_rol,
          fecha_nacimiento || null,
          fecha_contratacion || null,
          domicilio || null,
          celular || null,
          correo,
          hashed,
          foto_perfil || null
        ]
      );

      connection.release();

      console.log('>> RAW REGISTER RESULT SETS:', JSON.stringify(resultSets, null, 2));

      // Extrae el inserted_id del resultado
      let insertedId = null;
      if (resultSets && Array.isArray(resultSets)) {
        for (let i = 0; i < resultSets.length; i++) {
          if (Array.isArray(resultSets[i]) && resultSets[i].length > 0) {
            const row = resultSets[i][0];
            insertedId = row.inserted_id || row.LAST_INSERT_ID();
            if (insertedId) break;
          }
        }
      }

      console.log('>> ID INSERTADO:', insertedId);

      return res.status(201).json({
        success: true,
        message: 'Registro exitoso. Por favor inicia sesión',
        id_personal: insertedId
      });
    } catch (dbErr) {
      connection.release();
      console.error('>> REGISTRO DB ERROR:', dbErr.code, dbErr.message);
      
      if (dbErr.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ 
          success: false, 
          message: 'CI o correo ya registrado en el sistema' 
        });
      }
      throw dbErr;
    }
  } catch (error) {
    console.error('>> REGISTRO ERROR COMPLETO:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error en el servidor: ' + error.message 
    });
  }
};

module.exports = { loginPersonal, registerPersonal };