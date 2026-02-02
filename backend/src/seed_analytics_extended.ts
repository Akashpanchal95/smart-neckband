import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

async function seedEnhancedAnalytics() {
    const client = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    try {
        await client.connect();
        console.log('Connected to database for analytics seeding.');

        // 1. Get all dogs
        const dogResult = await client.query('SELECT id, name, device_id FROM dogs');
        const dogs = dogResult.rows;

        if (dogs.length === 0) {
            console.log('No dogs found. Please run setup_db.ts first.');
            return;
        }

        const now = new Date();
        const telemetryBatch: any[] = [];
        const activityBatch: any[] = [];

        console.log(`Generating data for ${dogs.length} dogs over 30 days...`);

        // 2. Generate data for last 30 days
        for (let daysAgo = 30; daysAgo >= 0; daysAgo--) {
            const dayDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
            dayDate.setHours(0, 0, 0, 0);

            for (const dog of dogs) {
                // Generate ~100 telemetry points per dog per day (every 15 mins approx)
                for (let minute = 0; minute < 1440; minute += 15) {
                    const timestamp = new Date(dayDate.getTime() + minute * 60 * 1000);
                    if (timestamp > now) continue;

                    const baseHR = 70 + Math.floor(Math.random() * 30);
                    const baseTemp = 38.0 + (Math.random() * 1.0);
                    const activities = ['resting', 'walking', 'running', 'playing', 'sleeping'];
                    const activityType = activities[Math.floor(Math.random() * activities.length)];

                    telemetryBatch.push({
                        dog_id: dog.id,
                        device_id: dog.device_id,
                        heart_rate: baseHR + (Math.random() * 10 - 5),
                        temperature: parseFloat((baseTemp + (Math.random() * 0.4 - 0.2)).toFixed(2)),
                        latitude: 28.6139 + (Math.random() * 0.01),
                        longitude: 77.2090 + (Math.random() * 0.01),
                        activity_type: activityType,
                        battery_level: 50 + Math.floor(Math.random() * 50),
                        timestamp: timestamp
                    });
                }

                // Generate ~10 activity classifications per day
                for (let i = 0; i < 10; i++) {
                    const startMin = Math.floor(Math.random() * 1400);
                    const windowStart = new Date(dayDate.getTime() + startMin * 60 * 1000);
                    const windowEnd = new Date(windowStart.getTime() + (10 + Math.random() * 20) * 60 * 1000);
                    if (windowEnd > now) continue;

                    const activityLabels = ['walking', 'running', 'resting', 'scratching', 'playing', 'sleeping'];
                    const label = activityLabels[Math.floor(Math.random() * activityLabels.length)];

                    activityBatch.push({
                        dog_id: dog.id,
                        device_id: dog.device_id,
                        activity_label: label,
                        confidence: 0.75 + Math.random() * 0.2,
                        motion_data: JSON.stringify({}),
                        window_start: windowStart,
                        window_end: windowEnd
                    });
                }
            }
        }

        console.log(`Inserting ${telemetryBatch.length} telemetry records in batches of 1000...`);
        // Batch insert telemetry
        for (let i = 0; i < telemetryBatch.length; i += 1000) {
            const batch = telemetryBatch.slice(i, i + 1000);
            try {
                await client.query(`
                    INSERT INTO device_data (dog_id, device_id, heart_rate, temperature, latitude, longitude, activity_type, battery_level, timestamp)
                    SELECT * FROM UNNEST($1::int[], $2::text[], $3::int[], $4::numeric[], $5::numeric[], $6::numeric[], $7::text[], $8::int[], $9::timestamp[])
                `, [
                    batch.map(d => d.dog_id),
                    batch.map(d => d.device_id || 'unknown_device'),
                    batch.map(d => Math.round(d.heart_rate)),
                    batch.map(d => d.temperature),
                    batch.map(d => d.latitude),
                    batch.map(d => d.longitude),
                    batch.map(d => d.activity_type),
                    batch.map(d => d.battery_level),
                    batch.map(d => d.timestamp)
                ]);
                console.log(`  Inserted batch ${i / 1000 + 1}/${Math.ceil(telemetryBatch.length / 1000)}`);
            } catch (err) {
                console.error(`  Failed to insert telemetry batch at index ${i}:`, err);
                throw err;
            }
        }

        console.log(`Inserting ${activityBatch.length} activity classifications in batches of 500...`);
        // Batch insert activity
        for (let i = 0; i < activityBatch.length; i += 500) {
            const batch = activityBatch.slice(i, i + 500);
            try {
                await client.query(`
                    INSERT INTO activity_classifications (dog_id, device_id, activity_label, confidence, motion_data, window_start, window_end)
                    SELECT * FROM UNNEST($1::int[], $2::text[], $3::text[], $4::numeric[], $5::jsonb[], $6::timestamp[], $7::timestamp[])
                `, [
                    batch.map(d => d.dog_id),
                    batch.map(d => d.device_id || 'unknown_device'),
                    batch.map(d => d.activity_label),
                    batch.map(d => d.confidence),
                    batch.map(d => d.motion_data),
                    batch.map(d => d.window_start),
                    batch.map(d => d.window_end)
                ]);
                console.log(`  Inserted batch ${i / 500 + 1}/${Math.ceil(activityBatch.length / 500)}`);
            } catch (err) {
                console.error(`  Failed to insert activity batch at index ${i}:`, err);
                throw err;
            }
        }

        console.log('Seeding completed successfully!');
    } catch (err) {
        console.error('Seeding failed:', err);
    } finally {
        await client.end();
    }
}

seedEnhancedAnalytics();
