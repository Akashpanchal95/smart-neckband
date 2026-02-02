/**
 * One-time script: update existing device_data latitude/longitude to India (Delhi NCR area).
 * Run: npx ts-node src/update_coords_india.ts
 * Or add to package.json: "update-coords-india": "ts-node src/update_coords_india.ts"
 */
import * as dotenv from 'dotenv';
dotenv.config();

import { pool } from './db';

const INDIA_BASE_LAT = 28.6139;
const INDIA_BASE_LON = 77.2090;
const SPREAD = 0.05; // ~5km spread

async function main() {
    const client = await pool.connect();
    try {
        const res = await client.query(
            `UPDATE device_data
             SET latitude = $1 + (random() * 2 - 1) * $2,
                 longitude = $3 + (random() * 2 - 1) * $2
             WHERE latitude IS NOT NULL AND longitude IS NOT NULL
             RETURNING id`,
            [INDIA_BASE_LAT, SPREAD, INDIA_BASE_LON]
        );
        console.log(`Updated ${res.rowCount ?? 0} device_data rows to India (Delhi NCR) coordinates.`);
    } finally {
        client.release();
        await pool.end();
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
