import { pool } from '../db';
import { debugLog } from '../utils/debugLog';

export interface ActivityClassification {
    id?: number;
    dog_id: number;
    device_id: string;
    activity_label: 'walking' | 'running' | 'resting' | 'scratching' | 'excessive_movement' | 'playing' | 'sleeping';
    confidence: number;
    motion_data: {
        accel_x: number[];
        accel_y: number[];
        accel_z: number[];
        gyro_x?: number[];
        gyro_y?: number[];
        gyro_z?: number[];
    };
    window_start: Date;
    window_end: Date;
    created_at?: Date;
}

export interface DailyActivitySummary {
    date: string;
    total_duration_minutes: number;
    activities: {
        label: string;
        duration_minutes: number;
        percentage: number;
    }[];
    behavior_change_detected: boolean;
    change_description?: string;
}

/**
 * Activity Classification Service - ML-based motion detection
 * 
 * Approach: Lightweight statistical classification
 * - Time-windowed analysis (5-10 second windows)
 * - Feature extraction from accelerometer/gyroscope
 * - Rule-based + threshold classification
 * - Suitable for edge inference or cloud processing
 */
export class ActivityClassificationService {
    /**
     * Classify activity from motion sensor data window
     * 
     * This is a lightweight implementation suitable for real-time inference.
     * In production, this could be replaced with a trained ML model (e.g., Random Forest, SVM, or TinyML).
     */
    static async classifyActivity(
        dogId: number,
        deviceId: string,
        motionWindow: {
            accel_x: number[];
            accel_y: number[];
            accel_z: number[];
            gyro_x?: number[];
            gyro_y?: number[];
            gyro_z?: number[];
            timestamps: Date[];
        }
    ): Promise<ActivityClassification> {
        if (motionWindow.accel_x.length < 5) {
            throw new Error('Insufficient data points for classification (minimum 5 required)');
        }

        // Feature extraction
        const features = this.extractFeatures(motionWindow);

        // Classification logic (rule-based + thresholds)
        const classification = this.classifyFromFeatures(features);

        // Store classification
        const windowStart = motionWindow.timestamps[0];
        const windowEnd = motionWindow.timestamps[motionWindow.timestamps.length - 1];

        const insertResult = await pool.query(
            `INSERT INTO activity_classifications
             (dog_id, device_id, activity_label, confidence, motion_data, window_start, window_end)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                dogId,
                deviceId,
                classification.label,
                classification.confidence,
                JSON.stringify({
                    accel_x: motionWindow.accel_x,
                    accel_y: motionWindow.accel_y,
                    accel_z: motionWindow.accel_z,
                    gyro_x: motionWindow.gyro_x || [],
                    gyro_y: motionWindow.gyro_y || [],
                    gyro_z: motionWindow.gyro_z || []
                }),
                windowStart,
                windowEnd
            ]
        );

        return {
            id: insertResult.rows[0].id,
            dog_id: dogId,
            device_id: deviceId,
            activity_label: classification.label,
            confidence: classification.confidence,
            motion_data: {
                accel_x: motionWindow.accel_x,
                accel_y: motionWindow.accel_y,
                accel_z: motionWindow.accel_z,
                gyro_x: motionWindow.gyro_x,
                gyro_y: motionWindow.gyro_y,
                gyro_z: motionWindow.gyro_z
            },
            window_start: windowStart,
            window_end: windowEnd,
            created_at: new Date()
        };
    }

    /**
     * Extract features from motion data
     */
    private static extractFeatures(motionWindow: {
        accel_x: number[];
        accel_y: number[];
        accel_z: number[];
        gyro_x?: number[];
        gyro_y?: number[];
        gyro_z?: number[];
    }): {
        meanAccel: number;
        stdAccel: number;
        maxAccel: number;
        variance: number;
        dominantAxis: 'x' | 'y' | 'z';
        movementIntensity: number;
        rotationIntensity?: number;
    } {
        // Calculate magnitude for each sample
        const magnitudes = motionWindow.accel_x.map((x, i) => {
            const y = motionWindow.accel_y[i];
            const z = motionWindow.accel_z[i];
            return Math.sqrt(x * x + y * y + z * z);
        });

        const meanAccel = magnitudes.reduce((a, b) => a + b, 0) / magnitudes.length;
        const variance = magnitudes.reduce((sum, val) => sum + Math.pow(val - meanAccel, 2), 0) / magnitudes.length;
        const stdAccel = Math.sqrt(variance);
        const maxAccel = Math.max(...magnitudes);

        // Dominant axis (highest variance)
        const xVar = this.calculateVariance(motionWindow.accel_x);
        const yVar = this.calculateVariance(motionWindow.accel_y);
        const zVar = this.calculateVariance(motionWindow.accel_z);
        const dominantAxis = xVar > yVar && xVar > zVar ? 'x' : yVar > zVar ? 'y' : 'z';

        // Movement intensity (normalized 0-1)
        const movementIntensity = Math.min(1, maxAccel / 20); // Assuming 20 m/s² is max expected

        // Rotation intensity (if gyro data available)
        let rotationIntensity: number | undefined;
        if (motionWindow.gyro_x && motionWindow.gyro_x.length > 0) {
            const gyroMagnitudes = motionWindow.gyro_x.map((x, i) => {
                const y = motionWindow.gyro_y?.[i] || 0;
                const z = motionWindow.gyro_z?.[i] || 0;
                return Math.sqrt(x * x + y * y + z * z);
            });
            rotationIntensity = Math.min(1, Math.max(...gyroMagnitudes) / 10); // Normalize to 0-1
        }

        return {
            meanAccel,
            stdAccel,
            maxAccel,
            variance,
            dominantAxis,
            movementIntensity,
            rotationIntensity
        };
    }

    private static calculateVariance(values: number[]): number {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    }

    /**
     * Classify activity from extracted features
     */
    private static classifyFromFeatures(features: {
        meanAccel: number;
        stdAccel: number;
        maxAccel: number;
        variance: number;
        dominantAxis: 'x' | 'y' | 'z';
        movementIntensity: number;
        rotationIntensity?: number;
    }): { label: ActivityClassification['activity_label']; confidence: number } {
        const { meanAccel, stdAccel, maxAccel, variance, movementIntensity, rotationIntensity } = features;

        // Classification rules (thresholds tuned for dog neckband)
        // Gravity is ~9.8 m/s², so resting should be close to that

        // Resting/Sleeping: Low variance, mean close to gravity
        if (meanAccel >= 8 && meanAccel <= 11 && stdAccel < 0.5 && variance < 0.3) {
            return { label: 'resting', confidence: 0.92 };
        }

        // Sleeping: Very low variance, minimal movement
        if (meanAccel >= 9.5 && meanAccel <= 10.5 && stdAccel < 0.2) {
            return { label: 'sleeping', confidence: 0.95 };
        }

        // Walking: Moderate variance, rhythmic pattern (detected via std)
        if (meanAccel >= 10 && meanAccel <= 15 && stdAccel >= 1 && stdAccel <= 3 && variance >= 1 && variance <= 5) {
            return { label: 'walking', confidence: 0.85 };
        }

        // Running: High variance, high max acceleration
        if (maxAccel > 18 && stdAccel > 3 && variance > 5) {
            return { label: 'running', confidence: 0.88 };
        }

        // Scratching: High rotation intensity, moderate movement, irregular pattern
        if (rotationIntensity && rotationIntensity > 0.6 && stdAccel > 2 && variance > 3) {
            return { label: 'scratching', confidence: 0.75 };
        }

        // Excessive movement (anomaly): Very high variance, erratic pattern
        if (stdAccel > 5 && variance > 10 && maxAccel > 25) {
            return { label: 'excessive_movement', confidence: 0.80 };
        }

        // Playing: Moderate to high activity, some rotation
        if (movementIntensity > 0.5 && stdAccel > 2 && (rotationIntensity === undefined || rotationIntensity < 0.6)) {
            return { label: 'playing', confidence: 0.70 };
        }

        // Default fallback
        if (meanAccel < 8) {
            return { label: 'resting', confidence: 0.60 };
        }

        return { label: 'walking', confidence: 0.65 };
    }

    /**
     * Get daily activity summary
     */
    static async getDailyActivitySummary(dogId: number, date?: Date, skipDetection: boolean = false): Promise<DailyActivitySummary> {
        // #region agent log
        const payloadEntry = { location: 'activityClassificationService.ts:getDailyActivitySummary', message: 'entry', data: { dogId }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' };
        debugLog(payloadEntry);
        // #endregion
        const targetDate = date || new Date();
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        const result = await pool.query(
            `SELECT activity_label, window_start, window_end,
                    EXTRACT(EPOCH FROM (window_end - window_start)) / 60 as duration_minutes
             FROM activity_classifications
             WHERE dog_id = $1
             AND window_start >= $2
             AND window_end <= $3
             ORDER BY window_start
             LIMIT 1000`,
            [dogId, startOfDay, endOfDay]
        );

        // #region agent log
        const payloadAfter = { location: 'activityClassificationService.ts:getDailyActivitySummary', message: 'after_query', data: { dogId, rowCount: result.rows.length }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H3' };
        debugLog(payloadAfter);
        // #endregion
        const rows = result.rows.map(r => ({
            activity_label: r.activity_label,
            duration_minutes: parseFloat(r.duration_minutes) || 0
        }));

        const activityMap: Record<string, number> = {};
        let totalMinutes = 0;
        rows.forEach(row => {
            const label = row.activity_label;
            const duration = row.duration_minutes;
            activityMap[label] = (activityMap[label] || 0) + duration;
            totalMinutes += duration;
        });

        const activities = Object.entries(activityMap).map(([label, duration]) => ({
            label,
            duration_minutes: Math.round(duration),
            percentage: totalMinutes > 0 ? Math.round((duration / totalMinutes) * 100) : 0
        })).sort((a, b) => b.duration_minutes - a.duration_minutes);

        const summary = {
            date: targetDate.toISOString().split('T')[0],
            total_duration_minutes: Math.round(totalMinutes),
            activities,
            behavior_change_detected: false as boolean,
            change_description: undefined as string | undefined
        };

        if (!skipDetection) {
            const behaviorChange = await this.detectBehaviorChange(dogId, targetDate, summary);
            summary.behavior_change_detected = behaviorChange.detected;
            summary.change_description = behaviorChange.description;
        }
        return summary;
    }

    /**
     * Detect behavior changes compared to previous day (pass todaySummary to avoid re-query)
     */
    private static async detectBehaviorChange(
        dogId: number,
        currentDate: Date,
        todaySummary?: DailyActivitySummary
    ): Promise<{ detected: boolean; description?: string }> {
        const yesterday = new Date(currentDate);
        yesterday.setDate(yesterday.getDate() - 1);

        const today = todaySummary ?? await this.getDailyActivitySummary(dogId, currentDate);
        const yesterdaySummary = await this.getDailyActivitySummary(dogId, yesterday, true);

        const todayMap = new Map(today.activities.map(a => [a.label, a.percentage]));
        const yesterdayMap = new Map(yesterdaySummary.activities.map(a => [a.label, a.percentage]));

        let significantChange = false;
        const changes: string[] = [];

        // Check for significant percentage changes (>20%)
        for (const [label, todayPct] of todayMap.entries()) {
            const yesterdayPct = yesterdayMap.get(label) || 0;
            const change = Math.abs(todayPct - yesterdayPct);
            if (change > 20) {
                significantChange = true;
                changes.push(`${label}: ${yesterdayPct}% → ${todayPct}%`);
            }
        }

        // Check for new activities
        for (const [label, todayPct] of todayMap.entries()) {
            if (!yesterdayMap.has(label) && todayPct > 10) {
                significantChange = true;
                changes.push(`New activity detected: ${label} (${todayPct}%)`);
            }
        }

        if (significantChange) {
            return {
                detected: true,
                description: `Behavior change detected: ${changes.join(', ')}`
            };
        }

        return { detected: false };
    }
}
