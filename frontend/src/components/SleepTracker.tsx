import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Moon, TrendingUp, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

interface SleepSession {
    id: number;
    sleep_start: string;
    sleep_end?: string;
    duration_minutes?: number;
    quality_score: number;
    sleep_type: 'deep' | 'light' | 'restless';
    wake_events: number;
    is_night_sleep: boolean;
}

interface SleepStats {
    avg_duration_minutes: number;
    avg_quality_score: number;
    total_sleep_hours: number;
    deep_sleep_percentage: number;
    restless_nights: number;
}

interface SleepTrackerProps {
    dogId: number;
}

const SleepTracker: React.FC<SleepTrackerProps> = ({ dogId }) => {
    const [history, setHistory] = useState<SleepSession[]>([]);
    const [stats, setStats] = useState<SleepStats | null>(null);
    const [loading, setLoading] = useState(false);

    const detectSleep = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_BASE_URL}/api/health/sleep/${dogId}/detect`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Sleep session detected');
            fetchData();
        } catch (err: any) {
            if (err.response?.status === 404) {
                toast.info('No sleep session detected in recent data');
            } else {
                toast.error(err.response?.data?.error || 'Failed to detect sleep');
            }
        } finally {
            setLoading(false);
        }
    };

    const fetchData = () => {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        axios.get(`${API_BASE_URL}/api/health/sleep/${dogId}/history?days=7`, { headers })
            .then(res => setHistory(res.data))
            .catch(err => {
                console.error('Error fetching sleep history:', err);
                setHistory([]);
            });

        axios.get(`${API_BASE_URL}/api/health/sleep/${dogId}/stats?days=7`, { headers })
            .then(res => setStats(res.data))
            .catch(err => {
                console.error('Error fetching sleep stats:', err);
                setStats(null);
            });
    };

    useEffect(() => {
        if (!dogId) return;
        fetchData();
        const interval = setInterval(fetchData, 5 * 60 * 1000); // Update every 5 minutes
        return () => clearInterval(interval);
    }, [dogId]);

    const getSleepTypeColor = (type: string) => {
        switch (type) {
            case 'deep': return '#10b981';
            case 'light': return '#3b82f6';
            case 'restless': return '#ef4444';
            default: return '#6b7280';
        }
    };

    const formatDuration = (minutes?: number) => {
        if (!minutes) return 'N/A';
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return `${hours}h ${mins}m`;
    };

    return (
        <div style={{
            backgroundColor: 'white',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            marginBottom: '1.5rem'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Moon size={20} />
                    Sleep Tracker
                </h3>
                <button
                    onClick={detectSleep}
                    disabled={loading}
                    style={{
                        padding: '0.5rem 1rem',
                        backgroundColor: '#6366f1',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.5rem',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.6 : 1
                    }}
                >
                    {loading ? 'Detecting...' : 'Detect Sleep'}
                </button>
            </div>

            {stats && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1.5rem',
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '0.75rem'
                }}>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Avg Duration</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>
                            {formatDuration(stats.avg_duration_minutes)}
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Quality Score</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>
                            {stats.avg_quality_score.toFixed(1)}/100
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Total Sleep</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>
                            {stats.total_sleep_hours}h
                        </div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Deep Sleep</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#10b981' }}>
                            {stats.deep_sleep_percentage}%
                        </div>
                    </div>
                </div>
            )}

            <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569', marginBottom: '0.75rem' }}>Recent Sleep Sessions</div>
                {history.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {history.slice(0, 5).map((session) => (
                            <div
                                key={session.id}
                                style={{
                                    padding: '1rem',
                                    backgroundColor: '#f8fafc',
                                    borderRadius: '0.5rem',
                                    border: `2px solid ${getSleepTypeColor(session.sleep_type)}40`
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
                                    <div>
                                        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.25rem' }}>
                                            {new Date(session.sleep_start).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit'
                                            })}
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                                            {session.is_night_sleep ? 'Night Sleep' : 'Day Sleep'}
                                        </div>
                                    </div>
                                    <div style={{
                                        padding: '0.25rem 0.75rem',
                                        borderRadius: '1rem',
                                        fontSize: '0.75rem',
                                        fontWeight: 700,
                                        backgroundColor: `${getSleepTypeColor(session.sleep_type)}20`,
                                        color: getSleepTypeColor(session.sleep_type),
                                        textTransform: 'uppercase'
                                    }}>
                                        {session.sleep_type}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '1rem', fontSize: '0.875rem', color: '#475569' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                        <Clock size={14} />
                                        {formatDuration(session.duration_minutes)}
                                    </div>
                                    <div>
                                        Quality: {session.quality_score.toFixed(0)}/100
                                    </div>
                                    {session.wake_events > 0 && (
                                        <div>
                                            {session.wake_events} wake event{session.wake_events !== 1 ? 's' : ''}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                        No sleep sessions recorded yet
                    </div>
                )}
            </div>
        </div>
    );
};

export default SleepTracker;
