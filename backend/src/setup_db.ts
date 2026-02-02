import { Client } from 'pg';
import * as dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

async function setupDatabase() {
    // 1. Connect to default 'postgres' database to check/create 'neckband' db
    const client = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: 'postgres', // Connect to default DB first
    });

    try {
        await client.connect();
        console.log('Connected to postgres database.');

        const dbName = process.env.DB_NAME || 'neckband';

        // Check if database exists
        const res = await client.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);

        if (res.rowCount === 0) {
            console.log(`Database '${dbName}' not found. Creating...`);
            await client.query(`CREATE DATABASE "${dbName}"`);
            console.log(`Database '${dbName}' created successfully.`);
        } else {
            console.log(`Database '${dbName}' already exists.`);
        }
    } catch (err) {
        console.error('Error checking/creating database:', err);
        process.exit(1);
    } finally {
        await client.end();
    }

    // 2. Connect to the target 'neckband' database to create tables
    const dbClient = new Client({
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '5432'),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    try {
        await dbClient.connect();
        console.log(`Connected to '${process.env.DB_NAME}' database.`);

        // Clean slate for mapping refactor - DROP tables to ensure schema updates
        console.log("Dropping existing tables for fresh schema...");
        await dbClient.query('DROP TABLE IF EXISTS voice_messages, medical_reminders, sleep_sessions, stress_events, activity_classifications, vet_appointments, vets, alerts, audit_logs, device_data, dogs, devices, users CASCADE');

        // 1. Create Devices Table
        const createDevicesTableQuery = `
            CREATE TABLE devices (
                id VARCHAR(50) PRIMARY KEY,
                status VARCHAR(20) DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createDevicesTableQuery);
        console.log("Table 'devices' created.");

        // 2. Create Dogs Table
        const createDogsTableQuery = `
            CREATE TABLE dogs (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                breed VARCHAR(100) NOT NULL,
                device_id VARCHAR(50) UNIQUE REFERENCES devices(id),
                is_lost BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createDogsTableQuery);
        console.log("Table 'dogs' created.");

        // 3. Create Device Data Table (Telemetry) - Extended with motion sensors
        const createTelemetryTableQuery = `
            CREATE TABLE device_data (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                device_id VARCHAR(50) REFERENCES devices(id),
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                heart_rate INTEGER,
                temperature DECIMAL(5, 2),
                latitude DECIMAL(9, 6),
                longitude DECIMAL(9, 6),
                activity_type VARCHAR(50),
                battery_level INTEGER,
                -- Motion sensor data for AI classification
                accel_x DECIMAL(10, 6),
                accel_y DECIMAL(10, 6),
                accel_z DECIMAL(10, 6),
                gyro_x DECIMAL(10, 6),
                gyro_y DECIMAL(10, 6),
                gyro_z DECIMAL(10, 6),
                -- Heart rate variability (HRV) for stress detection
                hrv_ms INTEGER
            );
        `;
        await dbClient.query(createTelemetryTableQuery);
        console.log("Table 'device_data' created with motion sensors.");

        // 4. Create Users Table
        const createUsersTableQuery = `
            CREATE TABLE users (
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                full_name VARCHAR(100),
                phone_number VARCHAR(20),
                role VARCHAR(20) DEFAULT 'user',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createUsersTableQuery);
        console.log("Table 'users' created.");

        // 4.1 Create Alerts Table
        const createAlertsTableQuery = `
            CREATE TABLE alerts (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                type VARCHAR(50) NOT NULL,
                severity VARCHAR(20) CHECK (severity IN ('info', 'warning', 'critical')),
                message TEXT NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createAlertsTableQuery);
        console.log("Table 'alerts' created.");

        // 4.2 Create Audit Logs Table
        const createAuditLogsTableQuery = `
            CREATE TABLE audit_logs (
                id SERIAL PRIMARY KEY,
                admin_email VARCHAR(255) NOT NULL,
                action VARCHAR(50) NOT NULL,
                details TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createAuditLogsTableQuery);
        console.log("Table 'audit_logs' created.");

        // 4.3 Create Vets Table
        const createVetsTableQuery = `
            CREATE TABLE IF NOT EXISTS vets (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                clinic_name VARCHAR(255) NOT NULL,
                license_number VARCHAR(100) UNIQUE,
                contact_email VARCHAR(255) UNIQUE NOT NULL,
                is_verified BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createVetsTableQuery);
        console.log("Table 'vets' created.");

        // 4.4 Create Vet Appointments Table
        const createVetAppointmentsTableQuery = `
            CREATE TABLE IF NOT EXISTS vet_appointments (
                id SERIAL PRIMARY KEY,
                vet_id INTEGER REFERENCES vets(id) ON DELETE CASCADE,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                status VARCHAR(50) DEFAULT 'scheduled',
                appointment_date TIMESTAMP,
                consultation_type VARCHAR(20),
                notes TEXT,
                started_at TIMESTAMP,
                ended_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createVetAppointmentsTableQuery);
        console.log("Table 'vet_appointments' created.");

        // 4.5 Create Stress Events Table
        const createStressEventsTableQuery = `
            CREATE TABLE IF NOT EXISTS stress_events (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                stress_score DECIMAL(4, 1) CHECK (stress_score >= 0 AND stress_score <= 100),
                stress_level VARCHAR(20) CHECK (stress_level IN ('low', 'medium', 'high')),
                insight TEXT NOT NULL,
                contributing_factors JSONB,
                baseline_hr INTEGER,
                current_hr INTEGER,
                hrv_ms INTEGER,
                activity_context VARCHAR(50),
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createStressEventsTableQuery);
        console.log("Table 'stress_events' created.");

        // 4.6 Create Activity Classifications Table
        const createActivityClassificationsTableQuery = `
            CREATE TABLE IF NOT EXISTS activity_classifications (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                device_id VARCHAR(50) REFERENCES devices(id),
                activity_label VARCHAR(50) NOT NULL,
                confidence DECIMAL(5, 4) CHECK (confidence >= 0 AND confidence <= 1),
                motion_data JSONB,
                window_start TIMESTAMP NOT NULL,
                window_end TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createActivityClassificationsTableQuery);
        console.log("Table 'activity_classifications' created.");

        // 4.7 Create Sleep Sessions Table
        const createSleepSessionsTableQuery = `
            CREATE TABLE IF NOT EXISTS sleep_sessions (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                sleep_start TIMESTAMP NOT NULL,
                sleep_end TIMESTAMP,
                duration_minutes INTEGER,
                quality_score DECIMAL(4, 1) CHECK (quality_score >= 0 AND quality_score <= 100),
                sleep_type VARCHAR(20) CHECK (sleep_type IN ('deep', 'light', 'restless')),
                wake_events INTEGER DEFAULT 0,
                avg_heart_rate INTEGER,
                is_night_sleep BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createSleepSessionsTableQuery);
        console.log("Table 'sleep_sessions' created.");

        // 4.8 Create Medical Reminders Table
        const createMedicalRemindersTableQuery = `
            CREATE TABLE IF NOT EXISTS medical_reminders (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                reminder_type VARCHAR(50) NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                scheduled_date TIMESTAMP NOT NULL,
                timezone VARCHAR(50) DEFAULT 'UTC',
                is_completed BOOLEAN DEFAULT FALSE,
                completed_at TIMESTAMP,
                snooze_count INTEGER DEFAULT 0,
                snooze_until TIMESTAMP,
                vet_id INTEGER REFERENCES vets(id),
                template_id VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createMedicalRemindersTableQuery);
        console.log("Table 'medical_reminders' created.");

        // 4.9 Create Voice Messages Table
        const createVoiceMessagesTableQuery = `
            CREATE TABLE IF NOT EXISTS voice_messages (
                id SERIAL PRIMARY KEY,
                dog_id INTEGER REFERENCES dogs(id) ON DELETE CASCADE,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                device_id VARCHAR(50) REFERENCES devices(id),
                audio_url TEXT,
                audio_base64 TEXT,
                duration_seconds INTEGER,
                file_size_bytes INTEGER,
                status VARCHAR(20) CHECK (status IN ('pending', 'sent', 'delivered', 'played', 'failed')) DEFAULT 'pending',
                delivery_acknowledged BOOLEAN DEFAULT FALSE,
                playback_acknowledged BOOLEAN DEFAULT FALSE,
                error_message TEXT,
                mqtt_message_id VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                sent_at TIMESTAMP,
                delivered_at TIMESTAMP,
                played_at TIMESTAMP
            );
        `;
        await dbClient.query(createVoiceMessagesTableQuery);
        console.log("Table 'voice_messages' created.");

        // 4.10 Create Dog Profiles Table (for breed, age, baseline calibration)
        const createDogProfilesTableQuery = `
            CREATE TABLE IF NOT EXISTS dog_profiles (
                dog_id INTEGER PRIMARY KEY REFERENCES dogs(id) ON DELETE CASCADE,
                breed VARCHAR(100),
                age_months INTEGER,
                weight_kg DECIMAL(5, 2),
                baseline_heart_rate INTEGER,
                baseline_temperature DECIMAL(5, 2),
                baseline_hrv_ms INTEGER,
                stress_calibration_data JSONB,
                timezone VARCHAR(50) DEFAULT 'UTC',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await dbClient.query(createDogProfilesTableQuery);
        console.log("Table 'dog_profiles' created.");

        // 5. Seed Devices
        console.log("Seeding devices...");
        const deviceIds = Array.from({ length: 10 }, (_, i) => `device_${i + 1}`);
        for (const id of deviceIds) {
            await dbClient.query('INSERT INTO devices (id) VALUES ($1)', [id]);
        }

        // 6. Seed Dogs mapped to Devices
        console.log("Seeding dogs with device mappings...");
        const dogSeeds = [
            ['Buddy', 'Golden Retriever', 'device_1'],
            ['Luna', 'Husky', 'device_2'],
            ['Charlie', 'Beagle', 'device_3'],
            ['Max', 'German Shepherd', 'device_4'],
            ['Bella', 'Labrador', 'device_5'],
            ['Rocky', 'Boxer', 'device_6'],
            ['Daisy', 'Poodle', 'device_7'],
            ['Cooper', 'Bulldog', 'device_8'],
            ['Milo', 'Dachshund', 'device_9'],
            ['Lucy', 'Chihuahua', 'device_10']
        ];

        for (const [name, breed, devId] of dogSeeds) {
            await dbClient.query('INSERT INTO dogs (name, breed, device_id) VALUES ($1, $2, $3)', [name, breed, devId]);
        }

        console.log("Database initialized with fresh Dog-Device mappings.");

        // 7. Seed Admin User
        console.log("Seeding admin user...");
        const adminHash = await bcrypt.hash('admin123', 10);
        await dbClient.query(
            `INSERT INTO users (email, password_hash, full_name, role) 
             VALUES ($1, $2, $3, 'admin')
             ON CONFLICT (email) 
             DO UPDATE SET password_hash = $2, role = 'admin', full_name = $3`,
            ['admin@neckband.com', adminHash, 'Super Admin']
        );
        console.log("Admin user created/updated: admin@neckband.com / admin123");
        
        // Verify the password hash
        const verifyResult = await dbClient.query('SELECT password_hash FROM users WHERE email = $1', ['admin@neckband.com']);
        if (verifyResult.rows.length > 0) {
            const isMatch = await bcrypt.compare('admin123', verifyResult.rows[0].password_hash);
            console.log(`Password verification: ${isMatch ? '✅ SUCCESS' : '❌ FAILED'}`);
            if (!isMatch) {
                console.log('⚠️  Warning: Password hash verification failed. Re-hashing...');
                const newHash = await bcrypt.hash('admin123', 10);
                await dbClient.query('UPDATE users SET password_hash = $1 WHERE email = $2', [newHash, 'admin@neckband.com']);
                console.log('✅ Password hash re-set successfully');
            }
        }

        // 8. Seed Sample Vets
        console.log("Seeding sample vets...");
        const vetSeeds = [
            ['Dr. Sarah Johnson', 'Paws & Claws Veterinary Clinic', 'VET-CA-2024-001', 'sarah.johnson@pawsclaws.com'],
            ['Dr. Michael Chen', 'Healthy Pets Animal Hospital', 'VET-CA-2024-002', 'mchen@healthypets.com'],
            ['Dr. Emily Rodriguez', 'Urban Vet Care', 'VET-CA-2024-003', 'emily.rodriguez@urbanvet.com'],
            ['Dr. James Wilson', 'Pet Wellness Center', 'VET-CA-2024-004', 'jwilson@petwellness.com']
        ];

        for (const [name, clinic, license, email] of vetSeeds) {
            await dbClient.query(
                'INSERT INTO vets (name, clinic_name, license_number, contact_email, is_verified) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (contact_email) DO NOTHING',
                [name, clinic, license, email, true]
            );
        }
        console.log("Sample vets created (all verified).");

        // 9. Seed Regular Users
        console.log("Seeding regular users...");
        const userPasswordHash = await bcrypt.hash('user123', 10);
        const userSeeds = [
            ['john.doe@example.com', userPasswordHash, 'John Doe', '+1-555-0101', 'user'],
            ['jane.smith@example.com', userPasswordHash, 'Jane Smith', '+1-555-0102', 'user'],
            ['mike.johnson@example.com', userPasswordHash, 'Mike Johnson', '+1-555-0103', 'user'],
            ['sarah.williams@example.com', userPasswordHash, 'Sarah Williams', '+1-555-0104', 'user'],
            ['david.brown@example.com', userPasswordHash, 'David Brown', '+1-555-0105', 'user']
        ];

        for (const [email, hash, fullName, phone, role] of userSeeds) {
            await dbClient.query(
                `INSERT INTO users (email, password_hash, full_name, phone_number, role) 
                 VALUES ($1, $2, $3, $4, $5) 
                 ON CONFLICT (email) 
                 DO UPDATE SET password_hash = $2, full_name = $3, phone_number = $4, role = $5`,
                [email, hash, fullName, phone, role]
            );
        }
        console.log(`${userSeeds.length} regular users created/updated. Password for all: user123`);
        
        // Verify user passwords
        for (const [email] of userSeeds) {
            const verifyResult = await dbClient.query('SELECT password_hash FROM users WHERE email = $1', [email]);
            if (verifyResult.rows.length > 0) {
                const isMatch = await bcrypt.compare('user123', verifyResult.rows[0].password_hash);
                if (!isMatch) {
                    console.log(`⚠️  Warning: Password mismatch for ${email}. Re-hashing...`);
                    const newHash = await bcrypt.hash('user123', 10);
                    await dbClient.query('UPDATE users SET password_hash = $1 WHERE email = $2', [newHash, email]);
                }
            }
        }
        console.log('✅ All user passwords verified and fixed if needed.');

        // 10. Seed Device Telemetry Data (Historical data for last 24 hours)
        console.log("Seeding device telemetry data...");
        const dogResult = await dbClient.query('SELECT id, device_id FROM dogs ORDER BY id');
        const dogs = dogResult.rows;
        
        // Define now at a higher scope so it's accessible throughout the seeding process
        const now = new Date();
        
        if (dogs.length > 0) {
            const telemetryBatch: any[] = [];
            
            // Generate data for last 24 hours, every 10 minutes = 144 data points per dog
            for (let hoursAgo = 24; hoursAgo >= 0; hoursAgo--) {
                for (let minuteOffset = 0; minuteOffset < 60; minuteOffset += 10) {
                    const timestamp = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000) - (minuteOffset * 60 * 1000));
                    
                    for (const dog of dogs) {
                        const baseHR = 70 + Math.floor(Math.random() * 40); // 70-110 BPM
                        const baseTemp = 37.5 + (Math.random() * 1.5); // 37.5-39°C
                        const baseLat = 28.6139 + (Math.random() * 0.1); // India (Delhi NCR)
                        const baseLon = 77.2090 + (Math.random() * 0.1);
                        const activities = ['resting', 'walking', 'running', 'playing'];
                        const battery = 80 + Math.floor(Math.random() * 20); // 80-100%
                        const activityType = activities[Math.floor(Math.random() * activities.length)];
                        
                        // Generate motion sensor data based on activity type
                        let accelX, accelY, accelZ, gyroX, gyroY, gyroZ, hrv;
                        
                        if (activityType === 'resting' || activityType === 'sleeping') {
                            // Low motion, gravity-dominated
                            accelX = 0.1 + (Math.random() * 0.2 - 0.1);
                            accelY = 0.1 + (Math.random() * 0.2 - 0.1);
                            accelZ = 9.8 + (Math.random() * 0.2 - 0.1); // Gravity
                            gyroX = (Math.random() * 0.5 - 0.25);
                            gyroY = (Math.random() * 0.5 - 0.25);
                            gyroZ = (Math.random() * 0.5 - 0.25);
                            hrv = 45 + Math.floor(Math.random() * 15); // Higher HRV when resting
                        } else if (activityType === 'walking') {
                            // Moderate motion, rhythmic
                            accelX = 0.5 + (Math.random() * 2 - 1);
                            accelY = 1.5 + (Math.random() * 2 - 1);
                            accelZ = 9.5 + (Math.random() * 1 - 0.5);
                            gyroX = (Math.random() * 2 - 1);
                            gyroY = (Math.random() * 2 - 1);
                            gyroZ = (Math.random() * 2 - 1);
                            hrv = 40 + Math.floor(Math.random() * 15);
                        } else if (activityType === 'running') {
                            // High motion, high acceleration
                            accelX = 2 + (Math.random() * 4 - 2);
                            accelY = 3 + (Math.random() * 4 - 2);
                            accelZ = 8 + (Math.random() * 3 - 1.5);
                            gyroX = (Math.random() * 5 - 2.5);
                            gyroY = (Math.random() * 5 - 2.5);
                            gyroZ = (Math.random() * 5 - 2.5);
                            hrv = 30 + Math.floor(Math.random() * 15); // Lower HRV when active
                        } else { // playing
                            // Variable motion
                            accelX = 1 + (Math.random() * 3 - 1.5);
                            accelY = 2 + (Math.random() * 3 - 1.5);
                            accelZ = 9 + (Math.random() * 2 - 1);
                            gyroX = (Math.random() * 4 - 2);
                            gyroY = (Math.random() * 4 - 2);
                            gyroZ = (Math.random() * 4 - 2);
                            hrv = 35 + Math.floor(Math.random() * 15);
                        }
                        
                        telemetryBatch.push({
                            dog_id: dog.id,
                            device_id: dog.device_id,
                            heart_rate: baseHR + Math.floor(Math.random() * 10) - 5,
                            temperature: parseFloat((baseTemp + (Math.random() * 0.5 - 0.25)).toFixed(2)),
                            latitude: parseFloat(baseLat.toFixed(6)),
                            longitude: parseFloat(baseLon.toFixed(6)),
                            activity_type: activityType,
                            battery_level: battery,
                            accel_x: parseFloat(accelX.toFixed(6)),
                            accel_y: parseFloat(accelY.toFixed(6)),
                            accel_z: parseFloat(accelZ.toFixed(6)),
                            gyro_x: parseFloat(gyroX.toFixed(6)),
                            gyro_y: parseFloat(gyroY.toFixed(6)),
                            gyro_z: parseFloat(gyroZ.toFixed(6)),
                            hrv_ms: hrv,
                            timestamp: timestamp
                        });
                    }
                }
            }

            // Insert in batches of 500 (safer for large datasets)
            for (let i = 0; i < telemetryBatch.length; i += 500) {
                const batch = telemetryBatch.slice(i, i + 500);
                
                // Use parameterized query with UNNEST for better performance
                const batchDogIds = batch.map(d => d.dog_id);
                const batchDeviceIds = batch.map(d => d.device_id);
                const heartRates = batch.map(d => d.heart_rate);
                const temperatures = batch.map(d => d.temperature);
                const latitudes = batch.map(d => d.latitude);
                const longitudes = batch.map(d => d.longitude);
                const activities = batch.map(d => d.activity_type);
                const batteries = batch.map(d => d.battery_level);
                const timestamps = batch.map(d => d.timestamp);
                
                const accelXs = batch.map(d => d.accel_x);
                const accelYs = batch.map(d => d.accel_y);
                const accelZs = batch.map(d => d.accel_z);
                const gyroXs = batch.map(d => d.gyro_x);
                const gyroYs = batch.map(d => d.gyro_y);
                const gyroZs = batch.map(d => d.gyro_z);
                const hrvValues = batch.map(d => d.hrv_ms);
                
                await dbClient.query(`
                    INSERT INTO device_data (dog_id, device_id, heart_rate, temperature, latitude, longitude, activity_type, battery_level, accel_x, accel_y, accel_z, gyro_x, gyro_y, gyro_z, hrv_ms, timestamp)
                    SELECT * FROM UNNEST($1::int[], $2::text[], $3::int[], $4::numeric[], $5::numeric[], $6::numeric[], $7::text[], $8::int[], $9::numeric[], $10::numeric[], $11::numeric[], $12::numeric[], $13::numeric[], $14::numeric[], $15::int[], $16::timestamp[])
                `, [batchDogIds, batchDeviceIds, heartRates, temperatures, latitudes, longitudes, activities, batteries, accelXs, accelYs, accelZs, gyroXs, gyroYs, gyroZs, hrvValues, timestamps]);
            }
            console.log(`Created ${telemetryBatch.length} telemetry records (24 hours of data for ${dogs.length} dogs)`);
        }

        // 11. Seed Alerts
        console.log("Seeding alerts...");
        if (dogs.length > 0) {
            const alertTypes = ['heart_rate', 'temperature', 'activity', 'battery'];
            const severities = ['info', 'warning', 'critical'];
            const alertMessages = [
                'Elevated heart rate detected during rest period',
                'Temperature slightly above normal range',
                'Unusual activity pattern detected',
                'Battery level below 20%',
                'Heart rate anomaly detected - please check pet',
                'Temperature spike detected',
                'Extended rest period - check if pet is okay',
                'Low battery warning - device needs charging'
            ];

            for (let i = 0; i < 15; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const hoursAgo = Math.floor(Math.random() * 48); // Last 48 hours
                const timestamp = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
                
                await dbClient.query(
                    'INSERT INTO alerts (dog_id, type, severity, message, timestamp) VALUES ($1, $2, $3, $4, $5)',
                    [
                        dog.id,
                        alertTypes[Math.floor(Math.random() * alertTypes.length)],
                        severities[Math.floor(Math.random() * severities.length)],
                        alertMessages[Math.floor(Math.random() * alertMessages.length)],
                        timestamp
                    ]
                );
            }
            console.log("Created 15 sample alerts.");
        }

        // 12. Seed Audit Logs
        console.log("Seeding audit logs...");
        const auditActions = ['LOGIN', 'VET_VERIFICATION', 'UPDATE_USER_ROLE', 'DELETE_USER', 'VIEW_DASHBOARD', 'EXPORT_DATA'];
        const auditDetails = [
            'Admin logged into system',
            'Verified new veterinarian clinic',
            'Updated user role to admin',
            'Deleted inactive user account',
            'Accessed admin dashboard',
            'Exported user data report',
            'Modified device settings',
            'Reviewed consultation logs'
        ];

        for (let i = 0; i < 20; i++) {
            const hoursAgo = Math.floor(Math.random() * 168); // Last week
            const timestamp = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
            
            await dbClient.query(
                'INSERT INTO audit_logs (admin_email, action, details, timestamp) VALUES ($1, $2, $3, $4)',
                [
                    'admin@neckband.com',
                    auditActions[Math.floor(Math.random() * auditActions.length)],
                    auditDetails[Math.floor(Math.random() * auditDetails.length)],
                    timestamp
                ]
            );
        }
        console.log("Created 20 sample audit log entries.");

        // 13. Seed Vet Appointments (Consultation History)
        console.log("Seeding vet consultation history...");
        const vetResult = await dbClient.query('SELECT id FROM vets ORDER BY id');
        const vets = vetResult.rows;
        const consultationTypes = ['chat', 'audio', 'video'];
        const appointmentStatuses = ['completed', 'active', 'scheduled'];

        if (dogs.length > 0 && vets.length > 0) {
            for (let i = 0; i < 12; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const vet = vets[Math.floor(Math.random() * vets.length)];
                const type = consultationTypes[Math.floor(Math.random() * consultationTypes.length)];
                const status = appointmentStatuses[Math.floor(Math.random() * appointmentStatuses.length)];
                const daysAgo = Math.floor(Math.random() * 30); // Last 30 days
                const startedAt = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
                const endedAt = status === 'completed' ? new Date(startedAt.getTime() + (15 + Math.random() * 30) * 60 * 1000) : null; // 15-45 min consultation
                
                await dbClient.query(
                    'INSERT INTO vet_appointments (vet_id, dog_id, status, consultation_type, notes, started_at, ended_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
                    [
                        vet.id,
                        dog.id,
                        status,
                        type,
                        `${type.charAt(0).toUpperCase() + type.slice(1)} consultation - ${status === 'completed' ? 'Completed successfully' : status === 'active' ? 'In progress' : 'Scheduled'}`,
                        startedAt,
                        endedAt
                    ]
                );
            }
            console.log("Created 12 sample vet consultation records.");
        }

        // 14. Add more vets (including unverified ones)
        console.log("Adding more vets (including pending verification)...");
        const additionalVets = [
            ['Dr. Lisa Anderson', 'Coastal Animal Hospital', 'VET-CA-2024-005', 'lisa.anderson@coastalvet.com', true],
            ['Dr. Robert Martinez', 'Sunset Pet Care', 'VET-CA-2024-006', 'rmartinez@sunsetpet.com', true],
            ['Dr. Jennifer Lee', 'Downtown Veterinary Services', 'VET-CA-2024-007', 'jlee@downtownvet.com', false],
            ['Dr. Thomas White', 'Green Valley Animal Clinic', 'VET-CA-2024-008', 'twhite@gvalley.com', false],
            ['Dr. Amanda Taylor', 'Riverside Pet Hospital', 'VET-CA-2024-009', 'ataylor@riverside.com', true]
        ];

        for (const [name, clinic, license, email, verified] of additionalVets) {
            await dbClient.query(
                'INSERT INTO vets (name, clinic_name, license_number, contact_email, is_verified) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (contact_email) DO NOTHING',
                [name, clinic, license, email, verified]
            );
        }
        console.log(`Added ${additionalVets.length} more vets (${additionalVets.filter(v => v[4]).length} verified, ${additionalVets.filter(v => !v[4]).length} pending).`);

        // 15. Seed Dog Profiles (baseline calibration data)
        console.log("Seeding dog profiles with baseline data...");
        for (const dog of dogs) {
            const breedResult = await dbClient.query('SELECT breed FROM dogs WHERE id = $1', [dog.id]);
            const breed = breedResult.rows[0]?.breed || 'Unknown';
            
            // Generate baseline values based on breed
            const breedBaselines: Record<string, { hr: number; temp: number; hrv: number }> = {
                'Golden Retriever': { hr: 75, temp: 38.5, hrv: 55 },
                'Husky': { hr: 70, temp: 38.0, hrv: 60 },
                'Beagle': { hr: 85, temp: 38.7, hrv: 50 },
                'German Shepherd': { hr: 80, temp: 38.5, hrv: 52 },
                'Labrador': { hr: 75, temp: 38.5, hrv: 55 },
                'Boxer': { hr: 90, temp: 38.8, hrv: 45 },
                'Poodle': { hr: 80, temp: 38.6, hrv: 50 },
                'Bulldog': { hr: 95, temp: 39.0, hrv: 40 },
                'Dachshund': { hr: 85, temp: 38.7, hrv: 48 },
                'Chihuahua': { hr: 100, temp: 38.9, hrv: 35 }
            };
            
            const defaults = breedBaselines[breed] || { hr: 80, temp: 38.5, hrv: 50 };
            const ageMonths = 12 + Math.floor(Math.random() * 84); // 1-7 years
            
            await dbClient.query(
                `INSERT INTO dog_profiles (dog_id, breed, age_months, baseline_heart_rate, baseline_temperature, baseline_hrv_ms)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (dog_id) DO UPDATE SET
                 breed = $2, age_months = $3, baseline_heart_rate = $4, baseline_temperature = $5, baseline_hrv_ms = $6`,
                [dog.id, breed, ageMonths, defaults.hr, defaults.temp, defaults.hrv]
            );
        }
        console.log(`Created/updated ${dogs.length} dog profiles.`);

        // 16. Seed Stress Events
        console.log("Seeding stress events...");
        if (dogs.length > 0) {
            for (let i = 0; i < 25; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const hoursAgo = Math.floor(Math.random() * 168); // Last week
                const timestamp = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
                const stressScore = Math.min(99.9, Math.floor(Math.random() * 100));
                const stressLevel = stressScore >= 70 ? 'high' : stressScore >= 40 ? 'medium' : 'low';
                
                await dbClient.query(
                    `INSERT INTO stress_events (dog_id, stress_score, stress_level, insight, baseline_hr, current_hr, hrv_ms, activity_context, timestamp)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [
                        dog.id,
                        stressScore,
                        stressLevel,
                        `Stress level: ${stressLevel}. ${stressScore >= 70 ? 'High stress detected' : stressScore >= 40 ? 'Moderate stress indicators' : 'Normal stress levels'}.`,
                        80,
                        75 + Math.floor(Math.random() * 30),
                        40 + Math.floor(Math.random() * 30),
                        ['resting', 'walking', 'running'][Math.floor(Math.random() * 3)],
                        timestamp
                    ]
                );
            }
            console.log("Created 25 sample stress events.");
        }

        // 17. Seed Activity Classifications
        console.log("Seeding activity classifications...");
        if (dogs.length > 0) {
            const activities = ['walking', 'running', 'resting', 'scratching', 'excessive_movement', 'playing', 'sleeping'];
            for (let i = 0; i < 50; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const activity = activities[Math.floor(Math.random() * activities.length)];
                const windowStart = new Date(now.getTime() - (Math.floor(Math.random() * 48) * 60 * 60 * 1000));
                const windowEnd = new Date(windowStart.getTime() + (5 + Math.random() * 10) * 60 * 1000); // 5-15 min windows
                
                await dbClient.query(
                    `INSERT INTO activity_classifications (dog_id, device_id, activity_label, confidence, motion_data, window_start, window_end)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [
                        dog.id,
                        dog.device_id,
                        activity,
                        0.7 + Math.random() * 0.25, // 0.7-0.95 confidence
                        JSON.stringify({
                            accel_x: Array(10).fill(0).map(() => Math.random() * 2),
                            accel_y: Array(10).fill(0).map(() => Math.random() * 2),
                            accel_z: Array(10).fill(0).map(() => 9.8 + Math.random() * 1)
                        }),
                        windowStart,
                        windowEnd
                    ]
                );
            }
            console.log("Created 50 sample activity classifications.");
            // Also add today's activity for each dog so Activity Tracker shows data immediately
            const startOfDay = new Date(now);
            startOfDay.setHours(0, 0, 0, 0);
            for (const dog of dogs) {
                if (!dog.device_id) continue;
                for (let i = 0; i < 6; i++) {
                    const windowStart = new Date(startOfDay.getTime() + i * 2 * 60 * 60 * 1000 + Math.floor(Math.random() * 45) * 60 * 1000);
                    if (windowStart > now) continue;
                    const windowEnd = new Date(windowStart.getTime() + (5 + Math.floor(Math.random() * 10)) * 60 * 1000);
                    if (windowEnd > now) continue;
                    const activity = activities[Math.floor(Math.random() * activities.length)];
                    await dbClient.query(
                        `INSERT INTO activity_classifications (dog_id, device_id, activity_label, confidence, motion_data, window_start, window_end)
                         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                        [dog.id, dog.device_id, activity, 0.7 + Math.random() * 0.25, JSON.stringify({ accel_x: [], accel_y: [], accel_z: [] }), windowStart, windowEnd]
                    );
                }
            }
            console.log("Added today's activity classifications for Activity Tracker.");
        }

        // 18. Seed Sleep Sessions
        console.log("Seeding sleep sessions...");
        if (dogs.length > 0) {
            for (let i = 0; i < 30; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const daysAgo = Math.floor(Math.random() * 7);
                const sleepStart = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));
                sleepStart.setHours(22 + Math.floor(Math.random() * 2), 0, 0, 0); // 10 PM - 12 AM
                const durationMinutes = 360 + Math.floor(Math.random() * 360); // 6-12 hours
                const sleepEnd = new Date(sleepStart.getTime() + durationMinutes * 60 * 1000);
                const wakeEvents = Math.floor(Math.random() * 5);
                const sleepType = wakeEvents === 0 && durationMinutes >= 480 ? 'deep' : wakeEvents >= 3 ? 'restless' : 'light';
                const qualityScore = Math.max(0, Math.min(99.9, 100 - (wakeEvents * 10) - (durationMinutes < 360 ? 20 : 0)));
                
                await dbClient.query(
                    `INSERT INTO sleep_sessions (dog_id, sleep_start, sleep_end, duration_minutes, quality_score, sleep_type, wake_events, avg_heart_rate, is_night_sleep)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [
                        dog.id,
                        sleepStart,
                        sleepEnd,
                        durationMinutes,
                        qualityScore,
                        sleepType,
                        wakeEvents,
                        70 + Math.floor(Math.random() * 20),
                        true
                    ]
                );
            }
            console.log("Created 30 sample sleep sessions.");
        }

        // 19. Seed Medical Reminders
        console.log("Seeding medical reminders...");
        if (dogs.length > 0) {
            const reminderTypes = ['vaccination', 'injection', 'medication', 'checkup'];
            const templates = ['core_vaccines', 'rabies', 'bordetella', 'heartworm', 'flea_tick', 'annual_checkup'];
            const userResult = await dbClient.query('SELECT id FROM users WHERE role = $1 LIMIT 1', ['user']);
            const userId = userResult.rows[0]?.id || 1;
            
            for (let i = 0; i < 15; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const daysFromNow = Math.floor(Math.random() * 60); // Next 60 days
                const scheduledDate = new Date(now.getTime() + (daysFromNow * 24 * 60 * 60 * 1000));
                scheduledDate.setHours(10 + Math.floor(Math.random() * 8), 0, 0, 0); // 10 AM - 6 PM
                
                await dbClient.query(
                    `INSERT INTO medical_reminders (dog_id, user_id, reminder_type, title, description, scheduled_date, timezone, is_completed, template_id)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [
                        dog.id,
                        userId,
                        reminderTypes[Math.floor(Math.random() * reminderTypes.length)],
                        `Medical Reminder ${i + 1}`,
                        `Scheduled medical event for ${dog.name}`,
                        scheduledDate,
                        'UTC',
                        Math.random() > 0.7, // 30% completed
                        templates[Math.floor(Math.random() * templates.length)]
                    ]
                );
            }
            console.log("Created 15 sample medical reminders.");
        }

        // 20. Seed Voice Messages
        console.log("Seeding voice messages...");
        if (dogs.length > 0) {
            const userResult = await dbClient.query('SELECT id FROM users WHERE role = $1 LIMIT 3', ['user']);
            const userIds = userResult.rows.map(r => r.id);
            
            for (let i = 0; i < 10; i++) {
                const dog = dogs[Math.floor(Math.random() * dogs.length)];
                const userId = userIds[Math.floor(Math.random() * userIds.length)] || 1;
                const hoursAgo = Math.floor(Math.random() * 168); // Last week
                const timestamp = new Date(now.getTime() - (hoursAgo * 60 * 60 * 1000));
                const statuses = ['sent', 'delivered', 'played', 'failed'];
                const status = statuses[Math.floor(Math.random() * statuses.length)];
                
                await dbClient.query(
                    `INSERT INTO voice_messages (dog_id, user_id, device_id, duration_seconds, file_size_bytes, status, created_at, sent_at, delivered_at, played_at)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                    [
                        dog.id,
                        userId,
                        dog.device_id,
                        5 + Math.floor(Math.random() * 25), // 5-30 seconds
                        50000 + Math.floor(Math.random() * 450000), // 50-500 KB
                        status,
                        timestamp,
                        status !== 'pending' ? timestamp : null,
                        ['delivered', 'played'].includes(status) ? new Date(timestamp.getTime() + 1000) : null,
                        status === 'played' ? new Date(timestamp.getTime() + 2000) : null
                    ]
                );
            }
            console.log("Created 10 sample voice messages.");
        }

        console.log("\n✅ Database setup complete with comprehensive dummy data!");
        console.log("\n📊 Summary:");
        console.log(`   - ${deviceIds.length} devices`);
        console.log(`   - ${dogSeeds.length} dogs`);
        console.log(`   - ${userSeeds.length + 1} users (1 admin + ${userSeeds.length} regular)`);
        console.log(`   - ${vetSeeds.length + additionalVets.length} veterinarians`);
        console.log(`   - Telemetry data for last 24 hours (with motion sensors)`);
        console.log(`   - 15 alerts`);
        console.log(`   - 20 audit log entries`);
        console.log(`   - 12 vet consultation records`);
        console.log(`   - ${dogs.length} dog profiles (baseline calibration)`);
        console.log(`   - 25 stress events`);
        console.log(`   - 50 activity classifications`);
        console.log(`   - 30 sleep sessions`);
        console.log(`   - 15 medical reminders`);
        console.log(`   - 10 voice messages`);

    } catch (err) {
        console.error('Error in setupDatabase:', err);
    } finally {
        await dbClient.end();
    }
}

setupDatabase();
