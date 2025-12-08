app.post('/api/patients', (req, res) => {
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

    // Validación mínima en backend (aunque también lo haga el frontend)
    if (!nombre || !apellido_paterno) {
        return res.status(400).json({
            success: false,
            message: 'Nombre y apellido paterno son obligatorios'
        });
    }

    const sql = `
        CALL sp_agregar_paciente(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,@id_out,@msg_out);
        SELECT @id_out AS id_paciente, @msg_out AS mensaje;
    `;

    const values = [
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
            console.error('Error ejecutando SP:', err);
            return res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }

        // results[1] contiene el SELECT con las variables OUT
        const resultado = results[1][0];
        const idGenerado = resultado.id_paciente;
        const mensajeSP = resultado.mensaje;

        if (idGenerado) {
            res.status(201).json({
                success: true,
                message: mensajeSP,
                paciente_id: idGenerado
            });
        } else {
            res.status(400).json({
                success: false,
                message: mensajeSP || 'No se pudo registrar el paciente'
            });
        }
    });
});

// Ruta de prueba rápida
app.get('/', (req, res) => {
    res.json({ message: 'Backend ventanilla - Registro de pacientes OK' });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});