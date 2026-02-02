import { Client } from 'pg';
import * as dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

async function resetAdminPassword() {
    const client = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME || 'neckband',
    });

    try {
        await client.connect();
        console.log("Connected to database");

        const adminEmail = 'admin@neckband.com';
        const adminPassword = 'admin123';

        // Check if admin exists
        const result = await client.query('SELECT * FROM users WHERE email = $1', [adminEmail]);
        
        if (result.rows.length === 0) {
            console.log("❌ Admin user not found. Creating admin user...");
            const newHash = await bcrypt.hash(adminPassword, 10);
            await client.query(
                "INSERT INTO users (email, password_hash, full_name, role) VALUES ($1, $2, $3, 'admin')",
                [adminEmail, newHash, 'Super Admin']
            );
            console.log("✅ Admin user created successfully");
        } else {
            const user = result.rows[0];
            console.log(`✅ Admin user found - ID: ${user.id}, Email: ${user.email}, Role: ${user.role}`);
            
            // Reset password hash and ensure role is admin (fix 403 if role was changed)
            console.log("Resetting password hash and ensuring role=admin...");
            const newHash = await bcrypt.hash(adminPassword, 10);
            await client.query(
                "UPDATE users SET password_hash = $1, role = 'admin' WHERE email = $2",
                [newHash, adminEmail]
            );
            console.log("✅ Password hash and role updated successfully");
            
            // Verify the new hash
            const verifyResult = await client.query('SELECT password_hash FROM users WHERE email = $1', [adminEmail]);
            const isMatch = await bcrypt.compare(adminPassword, verifyResult.rows[0].password_hash);
            console.log(`✅ Password verification: ${isMatch ? 'SUCCESS' : 'FAILED'}`);
        }

        console.log("\n" + "=".repeat(60));
        console.log("✅ Admin password reset complete!");
        console.log("=".repeat(60));
        console.log(`Email: ${adminEmail}`);
        console.log(`Password: ${adminPassword}`);
        console.log("\nYou can now login with these credentials.");

    } catch (err: any) {
        console.error("❌ Error:", err.message);
        console.error(err);
        process.exit(1);
    } finally {
        await client.end();
    }
}

resetAdminPassword();
