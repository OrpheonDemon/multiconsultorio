app.post('/api/appointments', (req, res) => {
    const {
        id_paciente,
        id_personal,
        id_servicio,
        fecha_cita,
        hora_cita,
        duracion_minutos = null,
        comentario = null
    } = req.body;

    // Validación básica
    if (!id_paciente || !id_personal || !id_servicio || !fecha_cita || !hora_cita) {
        return res.status(400).json({
            success: false,
            message: 'Campos obligatorios: paciente, personal (médico), servicio, fecha y hora'
        });
    }

    const sql = `
        CALL sp_registrar_cita(?,?,?,?,?,?,?,@id_out,@msg_out);
        SELECT @id_out AS id_cita, @msg_out AS mensaje;
    `;

    const values = [
        id_paciente,
        id_personal,
        id_servicio,
        fecha_cita,
        hora_cita,
        duracion_minutos,
        comentario
    ];

    db.query(sql, values, (err, results) => {
        if (err) {
            console.error('Error ejecutando sp_registrar_cita:', err);
            return res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }

        const resultado = results[1][0];
        const idGenerado = resultado.id_cita;
        const mensajeSP = resultado.mensaje;

        if (idGenerado) {
            res.status(201).json({
                success: true,
                message: mensajeSP,
                cita_id: idGenerado
            });
        } else {
            res.status(400).json({
                success: false,
                message: mensajeSP || 'No se pudo registrar la cita'
            });
        }
    });
});

// ========================================
// Ruta PUT /api/appointments/:id/reschedule → Reprogramar cita
// ========================================
app.put('/api/appointments/:id/reschedule', (req, res) => {
    const { id } = req.params;
    const { fecha_cita, hora_cita } = req.body;

    if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID inválido' });
    }

    if (!fecha_cita || !hora_cita) {
        return res.status(400).json({
            success: false,
            message: 'Nueva fecha y hora son obligatorias'
        });
    }

    const sql = `
        CALL sp_reprogramar_cita(?,?,?,@msg_out);
        SELECT @msg_out AS mensaje;
    `;

    const values = [
        parseInt(id),
        fecha_cita,
        hora_cita
    ];

    db.query(sql, values, (err, results) => {
        if (err) {
            console.error('Error ejecutando sp_reprogramar_cita:', err);
            return res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }

        const mensajeSP = results[1][0].mensaje;

        if (mensajeSP.includes('exitosa')) {
            res.status(200).json({
                success: true,
                message: mensajeSP
            });
        } else {
            res.status(400).json({
                success: false,
                message: mensajeSP
            });
        }
    });
});

// ========================================
// Ruta GET /api/appointments → Listar citas (para ventanilla y médicos)
// Puede filtrar por id_personal (para médicos) o fecha (opcional)
// Ej: ?id_personal=5&fecha=2023-10-01
// ========================================
app.get('/api/appointments', (req, res) => {
    const { id_personal, fecha } = req.query;

    let sql = `
        SELECT 
            c.id_cita,
            c.id_paciente,
            CONCAT(p.nombre, ' ', p.apellido_paterno) AS paciente_nombre,
            c.id_personal,
            CONCAT(per.nombres, ' ', per.apellido_paterno) AS medico_nombre,
            c.id_servicio,
            s.nombre AS servicio_nombre,
            c.fecha_cita,
            c.hora_cita,
            c.duracion_minutos,
            c.comentario,
            c.estado_cita,
            c.flag_reprogramada,
            c.nro_reprogramaciones,
            c.motivo_cancelacion
        FROM tcita c
        INNER JOIN tpaciente p ON c.id_paciente = p.id_paciente
        INNER JOIN tpersonal per ON c.id_personal = per.id_personal
        INNER JOIN tservicio s ON c.id_servicio = s.id_servicio
        WHERE c.estado = TRUE
    `;

    const values = [];

    if (id_personal) {
        sql += ' AND c.id_personal = ?';
        values.push(parseInt(id_personal));
    }

    if (fecha) {
        sql += ' AND c.fecha_cita = ?';
        values.push(fecha);
    }

    sql += ' ORDER BY c.fecha_cita DESC, c.hora_cita DESC';

    db.query(sql, values, (err, results) => {
        if (err) {
            console.error('Error listando citas:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        res.json({
            success: true,
            citas: results
        });
    });
});

// ========================================
// Ruta GET /api/appointments/:id → Obtener una cita específica
// ========================================
app.get('/api/appointments/:id', (req, res) => {
    const { id } = req.params;

    if (isNaN(id)) {
        return res.status(400).json({ success: false, message: 'ID inválido' });
    }

    const sql = `
        SELECT 
            c.id_cita,
            c.id_paciente,
            CONCAT(p.nombre, ' ', p.apellido_paterno) AS paciente_nombre,
            c.id_personal,
            CONCAT(per.nombres, ' ', per.apellido_paterno) AS medico_nombre,
            c.id_servicio,
            s.nombre AS servicio_nombre,
            c.fecha_cita,
            c.hora_cita,
            c.duracion_minutos,
            c.comentario,
            c.estado_cita,
            c.flag_reprogramada,
            c.nro_reprogramaciones,
            c.motivo_cancelacion
        FROM tcita c
        INNER JOIN tpaciente p ON c.id_paciente = p.id_paciente
        INNER JOIN tpersonal per ON c.id_personal = per.id_personal
        INNER JOIN tservicio s ON c.id_servicio = s.id_servicio
        WHERE c.id_cita = ? AND c.estado = TRUE
    `;

    db.query(sql, [id], (err, results) => {
        if (err) {
            console.error('Error consultando cita:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        if (results.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Cita no encontrada o inactiva'
            });
        }

        res.json({
            success: true,
            cita: results[0]
        });
    });
});

// ========================================
// Rutas GET para opciones en selects (pacientes, médicos, servicios)
// ========================================

// GET /api/patients → Listar pacientes activos (para select)
app.get('/api/patients', (req, res) => {
    const sql = `
        SELECT id_paciente, CONCAT(nombre, ' ', apellido_paterno, ' ', IFNULL(apellido_materno, '')) AS nombre_completo
        FROM tpaciente
        WHERE estado = TRUE
        ORDER BY apellido_paterno ASC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error listando pacientes:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        res.json({
            success: true,
            pacientes: results
        });
    });
});

// GET /api/doctors → Listar médicos activos (asumir rol médico, ajusta id_rol si es necesario)
app.get('/api/doctors', (req, res) => {
    const sql = `
        SELECT id_personal, CONCAT(nombres, ' ', apellido_paterno, ' ', IFNULL(apellido_materno, '')) AS nombre_completo
        FROM tpersonal
        WHERE id_rol = (SELECT id_rol FROM trol WHERE nombre_rol = 'Medico')  -- Ajusta 'Medico' al nombre real en trol
        AND estado = TRUE
        ORDER BY apellido_paterno ASC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error listando médicos:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        res.json({
            success: true,
            doctors: results
        });
    });
});

// GET /api/services → Listar servicios activos
app.get('/api/services', (req, res) => {
    const sql = `
        SELECT id_servicio, nombre
        FROM tservicio
        WHERE estado = TRUE
        ORDER BY nombre ASC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Error listando servicios:', err);
            return res.status(500).json({ success: false, message: 'Error del servidor' });
        }

        res.json({
            success: true,
            services: results
        });
    });
});