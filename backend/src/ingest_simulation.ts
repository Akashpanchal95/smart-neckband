import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

// Configuration
const BATCH_SIZE = 50;
const INSERT_INTERVAL_MS = 60000; // 1 minute
const DEVICE_COUNT = 10;
const DEVICE_IDS = Array.from({ length: DEVICE_COUNT }, (_, i) => `device_${i + 1}`);

// Setup Postgres Pool
const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

interface DeviceData {
    device_id: string;
    heart_rate: number;
    temperature: number;
    latitude: number;
    longitude: number;
    activity_type: string;
    battery_level: number;
}

// Helper to generate random data
function generateRandomData(deviceId: string): DeviceData {
    const activities = ['resting', 'walking', 'running', 'playing'];
    return {
        device_id: deviceId,
        heart_rate: Math.floor(Math.random() * (160 - 60) + 60), // 60-160 bpm
        temperature: parseFloat((Math.random() * (40 - 37.5) + 37.5).toFixed(2)), // 37.5 - 40.0 C
        latitude: 28.6139 + (Math.random() - 0.5) * 0.01, // India (Delhi NCR)
        longitude: 77.2090 + (Math.random() - 0.5) * 0.01,
        activity_type: activities[Math.floor(Math.random() * activities.length)],
        battery_level: Math.floor(Math.random() * 100),
    };
}

interface DogDeviceMapping {
    dog_id: number;
    device_id: string;
}

async function ingestData() {
    console.log("Fetching Dog-Device mappings from database...");
    let mappings: DogDeviceMapping[] = [];

    try {
        const res = await pool.query('SELECT id as dog_id, device_id FROM dogs WHERE device_id IS NOT NULL');
        mappings = res.rows;
        console.log(`Found ${mappings.length} active mappings.`);
    } catch (err) {
        console.error('Error fetching mappings:', err);
        process.exit(1);
    }

    if (mappings.length === 0) {
        console.warn("No active Dog-Device mappings found. Ingestion will not start.");
        return;
    }

    console.log(`Starting data ingestion simulation for ${mappings.length} dogs...`);

    // Diagnostic: Check table schema once
    const client = await pool.connect();
    try {
        const res = await client.query("SELECT version()");
        console.log("Postgres Version:", res.rows[0].version);
        const colRes = await client.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'device_data'");
        console.log("Columns in device_data:", JSON.stringify(colRes.rows));
    } catch (err) {
        console.error("Diagnostic error:", err);
    } finally {
        client.release();
    }

    setInterval(async () => {
        // Refresh mappings on every cycle to stay in sync with the database
        let mappings: DogDeviceMapping[] = [];
        try {
            const res = await pool.query('SELECT id as dog_id, device_id FROM dogs WHERE device_id IS NOT NULL');
            mappings = res.rows;
        } catch (err) {
            console.error('[Ingestion] Error refreshing mappings:', err);
            return;
        }

        if (mappings.length === 0) {
            console.warn("[Ingestion] No active Dog-Device mappings found.");
            return;
        }

        const batch: (DeviceData & { dog_id: number; timestamp: Date })[] = [];
        const baseTime = new Date();

        // Generate data for each mapped dog-device pair with unique timestamps
        for (let i = 0; i < BATCH_SIZE; i++) {
            const mapping = mappings[Math.floor(Math.random() * mappings.length)];
            const data = generateRandomData(mapping.device_id);
            // Add 2-second offset for each record to ensure unique timestamps
            const timestamp = new Date(baseTime.getTime() - (BATCH_SIZE - i) * 2000);
            batch.push({ ...data, dog_id: mapping.dog_id, timestamp });
        }

        const client = await pool.connect();
        try {
            const query = `
                INSERT INTO device_data (dog_id, device_id, heart_rate, temperature, latitude, longitude, activity_type, battery_level, timestamp)
                SELECT * FROM UNNEST (
                    $1::int[], 
                    $2::text[], 
                    $3::int[], 
                    $4::numeric[], 
                    $5::numeric[], 
                    $6::numeric[], 
                    $7::text[], 
                    $8::int[],
                    $9::timestamp[]
                ) AS t(dg_id, dv_id, hr, temp, lat, lon, act, bat, ts)
            `;

            await client.query(query, [
                batch.map(d => d.dog_id),
                batch.map(d => d.device_id),
                batch.map(d => d.heart_rate),
                batch.map(d => d.temperature),
                batch.map(d => d.latitude),
                batch.map(d => d.longitude),
                batch.map(d => d.activity_type),
                batch.map(d => d.battery_level),
                batch.map(d => d.timestamp)
            ]);

            console.log(`Ingested ${batch.length} records at ${new Date().toISOString()}`);

        } catch (err) {
            console.error('[Ingestion] Error inserting batch:', err);
        } finally {
            client.release();
        }

    }, 10000); // Increased frequency to 10 seconds for better real-time feel
}

// Handle shutdown
process.on('SIGINT', async () => {
    console.log('Shutting down...');
    await pool.end();
    process.exit(0);
});

ingestData();
