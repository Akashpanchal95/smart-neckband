import { Client } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

const targetEmail = process.argv[2] || 'admin@neckband.com';

async function setAdminRole() {
    console.log(`Checking role for: ${targetEmail}`);

    const client = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME || 'neckband',
    });

    try {
        await client.connect();

        // 1. Check current user
        const res = await client.query("SELECT * FROM users WHERE email = $1", [targetEmail]);

        if (res.rows.length === 0) {
            console.error(`❌ User '${targetEmail}' not found!`);
            process.exit(1);
        }

        const user = res.rows[0];
        console.log(`Current Role: ${user.role}`);

        if (user.role === 'admin') {
            console.log("✅ User is already an admin.");
        } else {
            console.log("🔄 Promoting user to 'admin'...");
            await client.query("UPDATE users SET role = 'admin' WHERE id = $1", [user.id]);
            console.log("✅ User promoted to admin successfully.");
        }

    } catch (err) {
        console.error("Error:", err);
    } finally {
        await client.end();
    }
}

setAdminRole();
