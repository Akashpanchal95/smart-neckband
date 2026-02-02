import { Client } from 'pg';
import * as dotenv from 'dotenv';
dotenv.config();

async function verify() {
    const client = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    try {
        await client.connect();
        const res = await client.query('SELECT count(*) FROM device_data');
        console.log('Total records in device_data:', res.rows[0].count);

        const recent = await client.query('SELECT * FROM device_data ORDER BY timestamp DESC LIMIT 5');
        console.log('Recent 5 records:', recent.rows);
    } catch (err) {
        console.error('Verification failed:', err);
    } finally {
        await client.end();
    }
}

verify();
