import { pool } from '../db';

export interface HealthInsight {
    type: 'anomaly' | 'prediction' | 'behavior';
    level: 'low' | 'medium' | 'high';
    message: string;
    timestamp: Date;
}

export class AIService {
    static async getInsights(dogId: number): Promise<HealthInsight[]> {
        const insights: HealthInsight[] = [];

        try {
            const res = await pool.query(
                'SELECT heart_rate, temperature, activity_type, battery_level FROM device_data WHERE dog_id = $1 ORDER BY timestamp DESC LIMIT 30',
                [dogId]
            );
            const data = res.rows.map(r => ({ ...r }));

            if (data.length < 5) return [];

            // 1. Anomaly Detection (Heart Rate)
            const heartRates = data.map(d => d.heart_rate);
            const avgHR = heartRates.reduce((a, b) => a + b, 0) / heartRates.length;
            const currentHR = heartRates[0];

            if (currentHR > avgHR * 1.3 || currentHR < avgHR * 0.7) {
                const msg = `Unusual Heart Rate detected: ${currentHR} BPM (Norm: ~${Math.round(avgHR)})`;
                insights.push({
                    type: 'anomaly',
                    level: 'high',
                    message: msg,
                    timestamp: new Date()
                });

                // Persist alert
                await pool.query(
                    "INSERT INTO alerts (dog_id, type, severity, message) VALUES ($1, 'heart_rate', 'critical', $2)",
                    [dogId, msg]
                ).catch(err => console.error('Alert persist error:', err));
            }

            // 2. Anomaly Detection (Temperature)
            const temps = data.map(d => parseFloat(d.temperature));
            const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
            const currentTemp = temps[0];

            if (currentTemp > avgTemp + 1.5) {
                const msg = `Slight temperature spike detected (${currentTemp}°C). Monitor for fever.`;
                insights.push({
                    type: 'anomaly',
                    level: 'medium',
                    message: msg,
                    timestamp: new Date()
                });

                // Persist alert
                await pool.query(
                    "INSERT INTO alerts (dog_id, type, severity, message) VALUES ($1, 'temperature', 'warning', $2)",
                    [dogId, msg]
                ).catch(err => console.error('Alert persist error:', err));
            }

            // 3. Behavior Classification
            const recentActivities = data.slice(0, 10).map(d => d.activity_type);
            const counts: Record<string, number> = {};
            recentActivities.forEach(a => counts[a] = (counts[a] || 0) + 1);

            const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];

            insights.push({
                type: 'behavior',
                level: 'low',
                message: `Current Behavior: ${dominant.charAt(0).toUpperCase() + dominant.slice(1)}. Activity level stable.`,
                timestamp: new Date()
            });

            // 4. Health Predictions
            const battery = data[0].battery_level;
            if (battery < 20) {
                insights.push({
                    type: 'prediction',
                    level: 'medium',
                    message: "Device battery critical. Telemetry may become intermittent soon.",
                    timestamp: new Date()
                });
            }

            if (currentHR > 140 && dominant === 'resting') {
                insights.push({
                    type: 'prediction',
                    level: 'high',
                    message: "High resting heart rate detected. Potential stress or anxiety predicted.",
                    timestamp: new Date()
                });
            }

        } catch (err) {
            console.error('Error in AIService:', err);
        }

        return insights;
    }
}
