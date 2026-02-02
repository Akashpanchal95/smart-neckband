import { Router } from 'express';
import { pool } from '../db';
import { authenticateToken } from '../middleware/auth';


const router = Router();

// 1. Vet Onboarding (Public or Authenticated)
router.post('/register', async (req, res) => {
    const { name, clinic_name, license_number, contact_email } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO vets (name, clinic_name, license_number, contact_email) VALUES ($1, $2, $3, $4) RETURNING *',
            [name, clinic_name, license_number, contact_email]
        );
        res.status(201).json(result.rows[0]);
    } catch (err: any) {
        if (err.code === '23505') return res.status(400).json({ error: 'Email or License already registered' });
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 2. Fetch Verified Vets (For Users)
router.get('/verified', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, name, clinic_name, contact_email FROM vets WHERE is_verified = true LIMIT 500');
        res.json(result.rows.map(r => ({ ...r })));
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 3. Appointment Logging (Requires Auth)
router.post('/appointments', authenticateToken, async (req, res) => {
    const { vet_id, dog_id, appointment_date, notes } = req.body;

    try {
        const result = await pool.query(
            'INSERT INTO vet_appointments (vet_id, dog_id, appointment_date, notes) VALUES ($1, $2, $3, $4) RETURNING *',
            [vet_id, dog_id, appointment_date, notes]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 4. Get Consultation History for a Dog
router.get('/dog/:dogId/history', authenticateToken, async (req, res) => {
    const { dogId } = req.params;

    try {
        const result = await pool.query(`
            SELECT a.*, v.name as vet_name, v.clinic_name 
            FROM vet_appointments a
            JOIN vets v ON a.vet_id = v.id
            WHERE a.dog_id = $1
            ORDER BY COALESCE(a.started_at, a.created_at) DESC
            LIMIT 10`,
            [dogId]
        );
        res.json(result.rows.map(r => ({ ...r })));
    } catch (err) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 5. Log Consultation Start (Chat, Audio, Video)
router.post('/consultations/start', authenticateToken, async (req, res) => {
    const { vet_id, dog_id, type } = req.body; // type: 'chat' | 'audio' | 'video'
    try {
        const result = await pool.query(
            'INSERT INTO vet_appointments (vet_id, dog_id, status, consultation_type, notes, started_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING *',
            [vet_id, dog_id, 'active', type, `Started ${type} consultation`]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 6. Log Consultation End
router.post('/consultations/:appointmentId/end', authenticateToken, async (req, res) => {
    const { appointmentId } = req.params;
    const { notes } = req.body;
    try {
        const result = await pool.query(
            'UPDATE vet_appointments SET status = $1, ended_at = NOW(), notes = COALESCE($2, notes) WHERE id = $3 RETURNING *',
            ['completed', notes, appointmentId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Appointment not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 7. Get Real-time Telemetry for Consultation (Latest vitals for a dog)
router.get('/consultations/telemetry/:dogId', authenticateToken, async (req, res) => {
    const { dogId } = req.params;
    try {
        const result = await pool.query(
            `SELECT heart_rate, temperature, timestamp 
             FROM device_data 
             WHERE dog_id = $1 
             ORDER BY timestamp DESC 
             LIMIT 1`,
            [dogId]
        );
        
        if (result.rows.length === 0) {
            return res.json({ heart_rate: null, temperature: null, timestamp: null });
        }
        
        res.json({
            heart_rate: result.rows[0].heart_rate,
            temperature: parseFloat(result.rows[0].temperature),
            timestamp: result.rows[0].timestamp
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;

