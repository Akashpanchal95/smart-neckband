/**
 * Seed activity_classifications for TODAY for all dogs so Activity Tracker shows data.
 * Run: npx ts-node src/seed_activity_today.ts  or  npm run seed-activity
 */
import { pool } from './db';

const ACTIVITIES = ['walking', 'running', 'resting', 'scratching', 'playing', 'sleeping'];

async function seedActivityToday() {
    const client = await pool.connect();
    try {
        const dogs = (await client.query('SELECT id, device_id FROM dogs WHERE device_id IS NOT NULL')).rows as { id: number; device_id: string }[];
        if (dogs.length === 0) {
            console.log('No dogs with a device assigned. Assign a device to at least one dog in the app, then run this again.');
            return;
        }

        const now = new Date();
        const startOfDay = new Date(now);
        startOfDay.setHours(0, 0, 0, 0);

        let inserted = 0;
        for (const dog of dogs) {
            const deviceId = dog.device_id;
            for (let i = 0; i < 8; i++) {
                const windowMinutes = 5 + Math.floor(Math.random() * 15);
                const windowStart = new Date(startOfDay.getTime() + i * 2 * 60 * 60 * 1000 + Math.floor(Math.random() * 60) * 60 * 1000);
                if (windowStart > now) continue;
                const windowEnd = new Date(windowStart.getTime() + windowMinutes * 60 * 1000);
                if (windowEnd > now) continue;

                const activity = ACTIVITIES[Math.floor(Math.random() * ACTIVITIES.length)];
                await client.query(
                    `INSERT INTO activity_classifications (dog_id, device_id, activity_label, confidence, motion_data, window_start, window_end)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [
                        dog.id,
                        deviceId,
                        activity,
                        0.7 + Math.random() * 0.25,
                        JSON.stringify({
                            accel_x: Array(10).fill(0).map(() => Math.random() * 2),
                            accel_y: Array(10).fill(0).map(() => Math.random() * 2),
                            accel_z: Array(10).fill(0).map(() => 9.8 + Math.random() * 1)
                        }),
                        windowStart,
                        windowEnd
                    ]
                );
                inserted++;
            }
        }

        console.log(`Inserted ${inserted} activity classifications for today. Activity Tracker should now show data.`);
    } finally {
        client.release();
        await pool.end();
    }
}

seedActivityToday().catch((err) => {
    console.error(err);
    process.exit(1);
});
