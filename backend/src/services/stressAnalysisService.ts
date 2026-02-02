import { pool } from '../db';

export interface StressEvent {
    id?: number;
    dog_id: number;
    stress_score: number;
    stress_level: 'low' | 'medium' | 'high';
    insight: string;
    contributing_factors?: {
        heart_rate_deviation?: number;
        hrv_deviation?: number;
        activity_context?: string;
        time_of_day?: string;
    };
    baseline_hr?: number;
    current_hr?: number;
    hrv_ms?: number;
    activity_context?: string;
    timestamp?: Date;
}

export interface DogBaseline {
    baseline_heart_rate: number;
    baseline_temperature: number;
    baseline_hrv_ms: number;
    breed: string;
    age_months?: number;
}

/**
 * Stress Analysis Service - AI-driven stress detection with explainability
 * 
 * Approach: Hybrid rule-based + statistical ML
 * - Baseline calibration per dog (first 7 days)
 * - Breed & age adjustments
 * - Heart rate variability (HRV) analysis
 * - Activity context awareness
 * - Time-of-day normalization
 */
export class StressAnalysisService {
    /**
     * Get or calculate baseline for a dog
     */
    static async getDogBaseline(dogId: number): Promise<DogBaseline> {
        // Check if profile exists
        const profileResult = await pool.query(
            'SELECT * FROM dog_profiles WHERE dog_id = $1',
            [dogId]
        );

        if (profileResult.rows.length > 0) {
            const profile = profileResult.rows[0];
            return {
                baseline_heart_rate: profile.baseline_heart_rate || 80,
                baseline_temperature: parseFloat(profile.baseline_temperature) || 38.5,
                baseline_hrv_ms: profile.baseline_hrv_ms || 50,
                breed: profile.breed || 'Unknown',
                age_months: profile.age_months
            };
        }

        // Calculate baseline from historical data (last 7 days, resting periods only)
        const baselineData = await pool.query(
            `SELECT heart_rate, temperature, hrv_ms, activity_type 
             FROM device_data 
             WHERE dog_id = $1 
             AND timestamp > NOW() - INTERVAL '7 days'
             AND activity_type IN ('resting', 'sleeping')
             ORDER BY timestamp DESC
             LIMIT 100`,
            [dogId]
        );

        if (baselineData.rows.length < 10) {
            // Use breed defaults if insufficient data
            return this.getBreedDefaults(dogId);
        }

        const heartRates = baselineData.rows.map(r => r.heart_rate).filter(hr => hr !== null);
        const temps = baselineData.rows.map(r => parseFloat(r.temperature)).filter(t => !isNaN(t));
        const hrvValues = baselineData.rows.map(r => r.hrv_ms).filter(h => h !== null);

        const baselineHR = heartRates.length > 0 
            ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
            : 80;
        const baselineTemp = temps.length > 0
            ? parseFloat((temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(2))
            : 38.5;
        const baselineHRV = hrvValues.length > 0
            ? Math.round(hrvValues.reduce((a, b) => a + b, 0) / hrvValues.length)
            : 50;

        // Get breed from dogs table
        const dogResult = await pool.query('SELECT breed FROM dogs WHERE id = $1', [dogId]);
        const breed = dogResult.rows[0]?.breed || 'Unknown';

        // Store baseline in profile
        await pool.query(
            `INSERT INTO dog_profiles (dog_id, breed, baseline_heart_rate, baseline_temperature, baseline_hrv_ms)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (dog_id) 
             DO UPDATE SET baseline_heart_rate = $3, baseline_temperature = $4, baseline_hrv_ms = $5, updated_at = NOW()`,
            [dogId, breed, baselineHR, baselineTemp, baselineHRV]
        );

        return { baseline_heart_rate: baselineHR, baseline_temperature: baselineTemp, baseline_hrv_ms: baselineHRV, breed };
    }

    /**
     * Get breed-specific defaults
     */
    private static async getBreedDefaults(dogId: number): Promise<DogBaseline> {
        const dogResult = await pool.query('SELECT breed FROM dogs WHERE id = $1', [dogId]);
        const breed = dogResult.rows[0]?.breed || 'Unknown';

        // Breed-specific baseline adjustments (BPM)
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

        return {
            baseline_heart_rate: defaults.hr,
            baseline_temperature: defaults.temp,
            baseline_hrv_ms: defaults.hrv,
            breed
        };
    }

    /**
     * Analyze current stress level from recent sensor data
     */
    static async analyzeStress(dogId: number): Promise<StressEvent> {
        // Get recent data (last 5 minutes)
        const recentData = await pool.query(
            `SELECT heart_rate, temperature, hrv_ms, activity_type, timestamp
             FROM device_data
             WHERE dog_id = $1
             AND timestamp > NOW() - INTERVAL '5 minutes'
             ORDER BY timestamp DESC
             LIMIT 10`,
            [dogId]
        );

        if (recentData.rows.length === 0) {
            throw new Error('Insufficient data for stress analysis. No recent telemetry data found.');
        }

        const baseline = await this.getDogBaseline(dogId);
        const latest = recentData.rows[0];
        
        // Validate required data
        if (!latest.heart_rate && latest.heart_rate !== 0) {
            throw new Error('Missing heart rate data for stress analysis');
        }
        
        const currentHR = latest.heart_rate;
        const currentHRV = latest.hrv_ms || baseline.baseline_hrv_ms || 50;
        const activityContext = latest.activity_type || 'unknown';

        // Calculate deviations
        const hrDeviation = ((currentHR - baseline.baseline_heart_rate) / baseline.baseline_heart_rate) * 100;
        const hrvDeviation = currentHRV ? ((baseline.baseline_hrv_ms - currentHRV) / baseline.baseline_hrv_ms) * 100 : 0;

        // Time-of-day adjustment (dogs are naturally more active during certain hours)
        const hour = new Date().getHours();
        const isNightTime = hour >= 22 || hour < 6;
        const timeContext = isNightTime ? 'night' : hour >= 6 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'evening';

        // Stress scoring algorithm (0-100)
        let stressScore = 0;
        const factors: any = {};

        // Factor 1: Heart rate deviation (40% weight)
        if (hrDeviation > 30) {
            stressScore += 40;
            factors.heart_rate_deviation = `+${hrDeviation.toFixed(1)}%`;
        } else if (hrDeviation > 15) {
            stressScore += 20;
            factors.heart_rate_deviation = `+${hrDeviation.toFixed(1)}%`;
        } else if (hrDeviation < -20 && activityContext === 'resting') {
            stressScore += 15; // Abnormally low HR during rest
            factors.heart_rate_deviation = `${hrDeviation.toFixed(1)}%`;
        }

        // Factor 2: HRV deviation (30% weight) - Lower HRV = Higher stress
        if (hrvDeviation > 30) {
            stressScore += 30;
            factors.hrv_deviation = `-${hrvDeviation.toFixed(1)}%`;
        } else if (hrvDeviation > 15) {
            stressScore += 15;
            factors.hrv_deviation = `-${hrvDeviation.toFixed(1)}%`;
        }

        // Factor 3: Activity context mismatch (20% weight)
        if (activityContext === 'resting' && hrDeviation > 20) {
            stressScore += 20;
            factors.activity_context = 'High HR during rest';
        } else if (activityContext === 'running' && hrDeviation < 10) {
            stressScore += 10; // Low HR during exercise could indicate fatigue/stress
            factors.activity_context = 'Low HR during exercise';
        }

        // Factor 4: Time-of-day anomaly (10% weight)
        if (isNightTime && activityContext !== 'resting' && hrDeviation > 15) {
            stressScore += 10;
            factors.time_of_day = 'Unusual activity at night';
        }

        // Normalize score to 0-100
        stressScore = Math.min(100, Math.max(0, stressScore));

        // Determine stress level
        let stressLevel: 'low' | 'medium' | 'high';
        let insight: string;

        if (stressScore >= 70) {
            stressLevel = 'high';
            insight = `High stress detected. Heart rate is ${hrDeviation > 0 ? 'elevated' : 'abnormal'} (${currentHR} BPM vs baseline ${baseline.baseline_heart_rate} BPM). ${factors.hrv_deviation ? `HRV indicates increased stress.` : ''} Consider checking on your pet.`;
        } else if (stressScore >= 40) {
            stressLevel = 'medium';
            insight = `Moderate stress indicators. Heart rate ${hrDeviation > 0 ? 'slightly elevated' : 'unusual'} (${currentHR} BPM). ${activityContext === 'resting' ? 'Monitor during rest period.' : 'Activity level may be contributing.'}`;
        } else {
            stressLevel = 'low';
            insight = `Stress levels appear normal. Heart rate: ${currentHR} BPM (baseline: ${baseline.baseline_heart_rate} BPM). Pet seems calm and comfortable.`;
        }

        // Store stress event
        const insertResult = await pool.query(
            `INSERT INTO stress_events 
             (dog_id, stress_score, stress_level, insight, contributing_factors, baseline_hr, current_hr, hrv_ms, activity_context)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
                dogId,
                stressScore,
                stressLevel,
                insight,
                JSON.stringify(factors),
                baseline.baseline_heart_rate,
                currentHR,
                currentHRV,
                activityContext
            ]
        );

        return {
            id: insertResult.rows[0].id,
            dog_id: dogId,
            stress_score: stressScore,
            stress_level: stressLevel,
            insight,
            contributing_factors: factors,
            baseline_hr: baseline.baseline_heart_rate,
            current_hr: currentHR,
            hrv_ms: currentHRV,
            activity_context: activityContext,
            timestamp: new Date()
        };
    }

    /**
     * Get stress trend history
     */
    static async getStressTrend(dogId: number, days: number = 7): Promise<StressEvent[]> {
        // Limit to prevent memory issues - max 500 records
        const result = await pool.query(
            `SELECT * FROM stress_events
             WHERE dog_id = $1
             AND timestamp > NOW() - INTERVAL '${Math.min(days, 30)} days'
             ORDER BY timestamp DESC
             LIMIT 500`,
            [dogId]
        );

        return result.rows.map(row => ({
            id: row.id,
            dog_id: row.dog_id,
            stress_score: parseFloat(row.stress_score),
            stress_level: row.stress_level,
            insight: row.insight,
            contributing_factors: row.contributing_factors,
            baseline_hr: row.baseline_hr,
            current_hr: row.current_hr,
            hrv_ms: row.hrv_ms,
            activity_context: row.activity_context,
            timestamp: row.timestamp
        }));
    }
}
