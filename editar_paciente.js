app.put('/api/patients/:id', (req, res) => {
    const { id } = req.params;
    const {
        nombre,
        apellido_paterno,
        apellido_materno = null,
        fecha_nacimiento = null,
        ci = null,
        estado_civil = null,
        domicilio = null,
        nacionalidad = null,
        tipo_sangre = null,
        alergias = null,
        contacto_emerg = null,
        enfermedad_base = null,
        observaciones = null,
        celular = null,
        correo = null,
        codigo_paciente = null
    } = req.body;

    // Validación básica
    if (!nombre || !apellido_paterno) {
        return res.status(400).json({
            success: false,
            message: 'Nombre y apellido paterno son obligatorios'
        });
    }

    // Validar que el ID sea número
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: 'ID de paciente inválido'
        });
    }

    const sql = `
        CALL sp_editar_paciente(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,@msg_out);
        SELECT @msg_out AS mensaje;
    `;

    const values = [
        parseInt(id),           // p_id_paciente
        nombre,
        apellido_paterno,
        apellido_materno,
        fecha_nacimiento,
        ci,
        estado_civil,
        domicilio,
        nacionalidad,
        tipo_sangre,
        alergias,
        contacto_emerg,
        enfermedad_base,
        observaciones,
        celular,
        correo,
        codigo_paciente
    ];

    db.query(sql, values, (err, results) => {
        if (err) {
            console.error('Error ejecutando sp_editar_paciente:', err);
            return res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }

        // El mensaje viene del SELECT final siempre viene en results[1]
        const mensajeSP = results[1][0].mensaje;

        // Si el procedimiento devuelve un mensaje de error personalizado
        if (mensajeSP.includes('no encontrado') || mensajeSP.includes('duplicado')) {
            return res.status(400).json({
                success: false,
                message: mensajeSP
            });
        }

        res.status(200).json({
            success: true,
            message: mensajeSP || 'Paciente actualizado correctamente'
        });
    });
});

// ========================================
// Ruta GET /api/patients/:id → Obtener un paciente para editar
// ========================================
app.get('/api/patients/:id', (req, res) => {
    const { id } = req.params;

    if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID inválido' });
    }

    const sql = `
        SELECT 
            id_paciente,
            nombre,
            apellido_paterno,
            apellido_materno,
            fecha_nacimiento,
            ci,
            estado_civil,
            domicilio,
            nacionalidad,
            tipo_sangre,
            alergias,
            contacto_emerg,
            enfermedad_base,
            observaciones,
            celular,
            correo,
            codigo_paciente,
            estado,
            fecha_creacion
        FROM tpaciente 
        WHERE id_paciente = ? AND estado = TRUE
    `;

    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error consultando paciente:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Paciente no encontrado o inactivo'
            });
        }

        res.json({
            success: true,
            paciente: results[0]
        });
    });
});