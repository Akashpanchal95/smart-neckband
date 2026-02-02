/**
 * Build a short, factual context string about a dog's recent health data
 * for use in AI chat (e.g. Gemini) so answers are grounded in this dog's data.
 */
import { pool } from '../db';
import { StressAnalysisService } from './stressAnalysisService';
import { ActivityClassificationService } from './activityClassificationService';
import { SleepDetectionService } from './sleepDetectionService';
import { AIService } from './aiService';
import { debugLog } from '../utils/debugLog';

export async function getDogContextForAI(dogId: number): Promise<string> {
    const parts: string[] = [];

    // #region agent log
    debugLog({ location: 'dogContextForAI.ts:getDogContextForAI', message: 'entry', data: { dogId }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' });
    // #endregion

    const CONTEXT_FETCH_TIMEOUT_MS = 12_000;

    try {
        const fetchContext = Promise.all([
            pool.query('SELECT name, breed FROM dogs WHERE id = $1', [dogId]).then(r => r.rows[0]),
            StressAnalysisService.getStressTrend(dogId, 1).catch(() => []),
            ActivityClassificationService.getDailyActivitySummary(dogId).catch(() => null),
            SleepDetectionService.getSleepStats(dogId, 1).catch(() => null),
            AIService.getInsights(dogId).catch(() => [])
        ]);
        const timeout = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Context fetch timeout')), CONTEXT_FETCH_TIMEOUT_MS)
        );
        const [dogRow, stressTrend, activitySummary, sleepStats, insights] = await Promise.race([fetchContext, timeout]);

        const name = (dogRow?.name || 'This dog').trim();
        const breed = (dogRow?.breed || '').trim();

        parts.push(`Dog: ${name}${breed ? ` (${breed})` : ''}.`);

        if (stressTrend && stressTrend.length > 0) {
            const latest = stressTrend[0];
            parts.push(`Recent stress: ${latest.stress_level} (score ${latest.stress_score}). ${latest.insight || ''}`);
            if (stressTrend.length > 1) {
                parts.push(`Stress trend: ${stressTrend.length} readings in last 24h.`);
            }
        } else {
            parts.push('No recent stress data.');
        }

        if (activitySummary) {
            const totalMin = activitySummary.total_duration_minutes || 0;
            const topActivities = (activitySummary.activities || []).slice(0, 3).map(a => `${a.label} ${a.duration_minutes}m`).join(', ');
            parts.push(`Today's activity: ${totalMin} min total. Main: ${topActivities || 'none recorded'}.`);
            if (activitySummary.behavior_change_detected && activitySummary.change_description) {
                parts.push(`Behavior change: ${activitySummary.change_description}`);
            }
        } else {
            parts.push('No activity summary for today.');
        }

        if (sleepStats && (sleepStats.total_sleep_hours > 0 || sleepStats.avg_duration_minutes > 0)) {
            parts.push(`Sleep (recent): avg ${sleepStats.avg_duration_minutes} min, quality ${sleepStats.avg_quality_score}, ${sleepStats.total_sleep_hours}h total; ${sleepStats.deep_sleep_percentage}% deep, ${sleepStats.restless_nights} restless.`);
        } else {
            parts.push('No recent sleep data.');
        }

        if (insights && insights.length > 0) {
            const lines = insights.slice(0, 5).map(i => `- ${i.message}`).join(' ');
            parts.push(`Insights: ${lines}`);
        }
    } catch (e) {
        const errMsg = e instanceof Error ? e.message : String(e);
        // #region agent log
        debugLog({ location: 'dogContextForAI.ts:getDogContextForAI', message: 'context_error', data: { dogId, error: errMsg }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' });
        // #endregion
        console.error('[getDogContextForAI]', e);
        parts.push('(Some data could not be loaded.)');
    }

    const context = parts.join(' ');
    // #region agent log
    debugLog({ location: 'dogContextForAI.ts:getDogContextForAI', message: 'exit', data: { dogId, contextLen: context.length }, timestamp: Date.now(), sessionId: 'debug-session', hypothesisId: 'H2' });
    // #endregion
    return context;
}
