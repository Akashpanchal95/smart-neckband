import { pool } from '../db';

export interface SleepSession {
    id?: number;
    dog_id: number;
    sleep_start: Date;
    sleep_end?: Date;
    duration_minutes?: number;
    quality_score: number;
    sleep_type: 'deep' | 'light' | 'restless';
    wake_events: number;
    avg_heart_rate?: number;
    is_night_sleep: boolean;
    created_at?: Date;
}

/**
 * Sleep Detection Service - Track and analyze dog sleep quality
 * 
 * Approach:
 * - Detect sleep periods from motion inactivity + heart rate trends
 * - Separate night vs day sleep
 * - Calculate quality score based on wake events, HR stability, duration
 * - Handle partial wake-ups
 */
export class SleepDetectionService {
    /**
     * Detect and record sleep session from recent data
     */
    static async detectSleepSession(dogId: number): Promise<SleepSession | null> {
        // Get recent data (last 2 hours) to detect sleep patterns
        // Limit to prevent memory issues - max 1000 records (approx 1 data point per 7 seconds)
        const recentData = await pool.query(
            `SELECT timestamp, heart_rate, activity_type, accel_x, accel_y, accel_z
             FROM device_data
             WHERE dog_id = $1
             AND timestamp > NOW() - INTERVAL '2 hours'
             ORDER BY timestamp ASC
             LIMIT 1000`,
            [dogId]
        );

        if (recentData.rows.length < 10) {
            return null; // Insufficient data
        }

        // Detect sleep periods (low motion + stable/reduced HR)
        const sleepPeriods = this.identifySleepPeriods(recentData.rows);

        if (sleepPeriods.length === 0) {
            return null;
        }

        // Process the most recent sleep period
        const latestPeriod = sleepPeriods[sleepPeriods.length - 1];
        const session = await this.analyzeSleepSession(dogId, latestPeriod, recentData.rows);

        // Store sleep session
        const insertResult = await pool.query(
            `INSERT INTO sleep_sessions
             (dog_id, sleep_start, sleep_end, duration_minutes, quality_score, sleep_type, wake_events, avg_heart_rate, is_night_sleep)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
                dogId,
                session.sleep_start,
                session.sleep_end,
                session.duration_minutes,
                session.quality_score,
                session.sleep_type,
                session.wake_events,
                session.avg_heart_rate,
                session.is_night_sleep
            ]
        );

        return {
            id: insertResult.rows[0].id,
            ...session
        };
    }

    /**
     * Identify sleep periods from data
     */
    private static identifySleepPeriods(data: any[]): Array<{ start: Date; end: Date; indices: number[] }> {
        const periods: Array<{ start: Date; end: Date; indices: number[] }> = [];
        let currentPeriod: number[] | null = null;

        for (let i = 0; i < data.length; i++) {
            const point = data[i];
            const motion = Math.sqrt(
                Math.pow(point.accel_x || 0, 2) +
                Math.pow(point.accel_y || 0, 2) +
                Math.pow(point.accel_z || 0, 2)
            );

            // Sleep threshold: motion < 1.5 m/s² (very low activity)
            const isSleeping = motion < 1.5 && (point.activity_type === 'resting' || point.activity_type === 'sleeping');

            if (isSleeping) {
                if (!currentPeriod) {
                    currentPeriod = [i];
                } else {
                    currentPeriod.push(i);
                }
            } else {
                if (currentPeriod && currentPeriod.length >= 5) {
                    // Minimum 5 consecutive points (~5 minutes) to count as sleep
                    periods.push({
                        start: new Date(data[currentPeriod[0]].timestamp),
                        end: new Date(data[currentPeriod[currentPeriod.length - 1]].timestamp),
                        indices: currentPeriod
                    });
                }
                currentPeriod = null;
            }
        }

        // Handle period that extends to end of data
        if (currentPeriod && currentPeriod.length >= 5) {
            periods.push({
                start: new Date(data[currentPeriod[0]].timestamp),
                end: new Date(data[currentPeriod[currentPeriod.length - 1]].timestamp),
                indices: currentPeriod
            });
        }

        return periods;
    }

    /**
     * Analyze sleep session quality
     */
    private static async analyzeSleepSession(
        dogId: number,
        period: { start: Date; end: Date; indices: number[] },
        allData: any[]
    ): Promise<Omit<SleepSession, 'id' | 'created_at'>> {
        const periodData = period.indices.map(i => allData[i]);
        const durationMs = period.end.getTime() - period.start.getTime();
        const durationMinutes = Math.round(durationMs / (1000 * 60));

        // Calculate average heart rate during sleep
        const heartRates = periodData.map(d => d.heart_rate).filter(hr => hr !== null);
        const avgHeartRate = heartRates.length > 0
            ? Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length)
            : undefined;

        // Detect wake events (temporary spikes in motion/HR)
        const wakeEvents = this.detectWakeEvents(periodData);

        // Determine sleep type
        const sleepType = this.determineSleepType(periodData, wakeEvents, durationMinutes);

        // Calculate quality score (0-100)
        const qualityScore = this.calculateQualityScore(durationMinutes, wakeEvents, periodData, avgHeartRate);

        // Determine if night sleep (22:00 - 06:00)
        const hour = period.start.getHours();
        const isNightSleep = hour >= 22 || hour < 6;

        return {
            dog_id: dogId,
            sleep_start: period.start,
            sleep_end: period.end,
            duration_minutes: durationMinutes,
            quality_score: qualityScore,
            sleep_type: sleepType,
            wake_events: wakeEvents,
            avg_heart_rate: avgHeartRate,
            is_night_sleep: isNightSleep
        };
    }

    /**
     * Detect wake events during sleep
     */
    private static detectWakeEvents(periodData: any[]): number {
        let wakeEvents = 0;
        let inWakeState = false;

        for (let i = 1; i < periodData.length; i++) {
            const prev = periodData[i - 1];
            const curr = periodData[i];

            const prevMotion = Math.sqrt(
                Math.pow(prev.accel_x || 0, 2) +
                Math.pow(prev.accel_y || 0, 2) +
                Math.pow(prev.accel_z || 0, 2)
            );
            const currMotion = Math.sqrt(
                Math.pow(curr.accel_x || 0, 2) +
                Math.pow(curr.accel_y || 0, 2) +
                Math.pow(curr.accel_z || 0, 2)
            );

            // Wake event: motion spike > 3 m/s² or HR increase > 20 BPM
            const motionSpike = currMotion - prevMotion > 2;
            const hrSpike = curr.heart_rate && prev.heart_rate && (curr.heart_rate - prev.heart_rate) > 20;

            if ((motionSpike || hrSpike) && !inWakeState) {
                wakeEvents++;
                inWakeState = true;
            } else if (currMotion < 1.5 && !hrSpike) {
                inWakeState = false;
            }
        }

        return wakeEvents;
    }

    /**
     * Determine sleep type
     */
    private static determineSleepType(
        periodData: any[],
        wakeEvents: number,
        durationMinutes: number
    ): 'deep' | 'light' | 'restless' {
        // Calculate HR variability during sleep
        const heartRates = periodData.map(d => d.heart_rate).filter(hr => hr !== null);
        if (heartRates.length < 2) return 'light';

        const hrVariance = this.calculateVariance(heartRates);

        // Deep sleep: Low wake events, low HR variance, longer duration
        if (wakeEvents === 0 && hrVariance < 50 && durationMinutes >= 60) {
            return 'deep';
        }

        // Restless: High wake events or high HR variance
        if (wakeEvents >= 3 || hrVariance > 200) {
            return 'restless';
        }

        // Light sleep: Everything else
        return 'light';
    }

    private static calculateVariance(values: number[]): number {
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        return values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    }

    /**
     * Calculate sleep quality score (0-100)
     */
    private static calculateQualityScore(
        durationMinutes: number,
        wakeEvents: number,
        periodData: any[],
        avgHeartRate?: number
    ): number {
        let score = 100;

        // Deduct for short sleep (< 30 min = -30, < 60 min = -15)
        if (durationMinutes < 30) {
            score -= 30;
        } else if (durationMinutes < 60) {
            score -= 15;
        }

        // Deduct for wake events (each event = -10 points, max -40)
        score -= Math.min(40, wakeEvents * 10);

        // Deduct for high HR variability (indicates restless sleep)
        const heartRates = periodData.map(d => d.heart_rate).filter(hr => hr !== null);
        if (heartRates.length > 1) {
            const hrVariance = this.calculateVariance(heartRates);
            if (hrVariance > 200) {
                score -= 20;
            } else if (hrVariance > 100) {
                score -= 10;
            }
        }

        // Bonus for optimal duration (8-12 hours for dogs)
        if (durationMinutes >= 480 && durationMinutes <= 720) {
            score += 10;
        }

        return Math.max(0, Math.min(100, score));
    }

    /**
     * Get sleep history
     */
    static async getSleepHistory(dogId: number, days: number = 7): Promise<SleepSession[]> {
        // Limit to prevent memory issues - max 100 sleep sessions
        const result = await pool.query(
            `SELECT * FROM sleep_sessions
             WHERE dog_id = $1
             AND sleep_start > NOW() - INTERVAL '${Math.min(days, 30)} days'
             ORDER BY sleep_start DESC
             LIMIT 100`,
            [dogId]
        );

        return result.rows.map(row => ({
            id: row.id,
            dog_id: row.dog_id,
            sleep_start: row.sleep_start,
            sleep_end: row.sleep_end,
            duration_minutes: row.duration_minutes,
            quality_score: parseFloat(row.quality_score),
            sleep_type: row.sleep_type,
            wake_events: row.wake_events,
            avg_heart_rate: row.avg_heart_rate,
            is_night_sleep: row.is_night_sleep,
            created_at: row.created_at
        }));
    }

    /**
     * Get sleep statistics
     */
    static async getSleepStats(dogId: number, days: number = 7): Promise<{
        avg_duration_minutes: number;
        avg_quality_score: number;
        total_sleep_hours: number;
        deep_sleep_percentage: number;
        restless_nights: number;
    }> {
        const history = await this.getSleepHistory(dogId, days);

        if (history.length === 0) {
            return {
                avg_duration_minutes: 0,
                avg_quality_score: 0,
                total_sleep_hours: 0,
                deep_sleep_percentage: 0,
                restless_nights: 0
            };
        }

        const totalMinutes = history.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
        const avgDuration = Math.round(totalMinutes / history.length);
        const avgQuality = history.reduce((sum, s) => sum + s.quality_score, 0) / history.length;
        const deepSleepCount = history.filter(s => s.sleep_type === 'deep').length;
        const restlessCount = history.filter(s => s.sleep_type === 'restless').length;

        return {
            avg_duration_minutes: avgDuration,
            avg_quality_score: Math.round(avgQuality * 10) / 10,
            total_sleep_hours: Math.round((totalMinutes / 60) * 10) / 10,
            deep_sleep_percentage: Math.round((deepSleepCount / history.length) * 100),
            restless_nights: restlessCount
        };
    }
}
