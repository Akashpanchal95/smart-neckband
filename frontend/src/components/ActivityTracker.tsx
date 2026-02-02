import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { Activity, TrendingUp, AlertCircle } from 'lucide-react';

interface ActivitySummary {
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

interface ActivityTrackerProps {
    dogId: number;
}

const emptySummary = (): ActivitySummary => ({
    date: new Date().toISOString().split('T')[0],
    total_duration_minutes: 0,
    activities: [],
    behavior_change_detected: false
});

const ActivityTracker: React.FC<ActivityTrackerProps> = ({ dogId }) => {
    const [summary, setSummary] = useState<ActivitySummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        if (!dogId) {
            setSummary(emptySummary());
            setLoading(false);
            setLoadError(false);
            return;
        }

        setLoading(true);
        setLoadError(false);
        const fetchSummary = () => {
            const token = localStorage.getItem('token');
            axios
                .get(`${API_BASE_URL}/api/health/activity/${dogId}/summary`, {
                    headers: { Authorization: `Bearer ${token}` },
                    timeout: 10000
                })
                .then(res => {
                    const data = res.data;
                    if (data && typeof data === 'object' && Array.isArray(data.activities)) {
                        setSummary(data);
                        setLoadError(false);
                    } else {
                        setSummary(emptySummary());
                    }
                    setLoading(false);
                })
                .catch(() => {
                    setSummary(emptySummary());
                    setLoadError(true);
                    setLoading(false);
                });
        };

        fetchSummary();
        const interval = setInterval(fetchSummary, 120000);
        return () => clearInterval(interval);
    }, [dogId]);

    const getActivityColor = (label: string) => {
        const colors: Record<string, string> = {
            'walking': '#3b82f6',
            'running': '#ef4444',
            'resting': '#10b981',
            'playing': '#f59e0b',
            'scratching': '#8b5cf6',
            'sleeping': '#6366f1',
            'excessive_movement': '#f97316'
        };
        return colors[label] || '#6b7280';
    };

    const formatLabel = (label: string) => {
        return label.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    };

    if (loading) {
        return (
            <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                padding: '1.5rem',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                marginBottom: '1.5rem'
            }}>
                <div style={{ textAlign: 'center', color: '#64748b' }}>Loading activity data...</div>
            </div>
        );
    }

    if (!summary) {
        return null;
    }

    const hasNoData = summary.activities.length === 0 && summary.total_duration_minutes === 0;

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
                    <Activity size={20} />
                    Activity Tracker
                </h3>
                {!hasNoData && (
                    <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                        {Math.round(summary.total_duration_minutes / 60)}h {summary.total_duration_minutes % 60}m today
                    </div>
                )}
            </div>

            {loadError && (
                <div style={{
                    textAlign: 'center',
                    padding: '1.5rem 1rem',
                    color: '#b91c1c',
                    fontSize: '0.9375rem',
                    backgroundColor: '#fef2f2',
                    borderRadius: '0.75rem',
                    border: '1px solid #fecaca',
                    marginBottom: '1rem'
                }}>
                    Couldn&apos;t load activity. Check your connection and try again.
                </div>
            )}

            {hasNoData && !loadError && (
                <div style={{
                    textAlign: 'center',
                    padding: '2rem 1rem',
                    color: '#64748b',
                    fontSize: '0.9375rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '0.75rem',
                    border: '1px dashed #e2e8f0'
                }}>
                    No activity data yet. Data comes from the collar or seed. For dev, run <code style={{ fontSize: '0.8125rem', padding: '0.125rem 0.375rem', background: '#e2e8f0', borderRadius: '0.25rem' }}>npm run seed-activity</code> (after assigning a device to this dog).
                </div>
            )}

            {summary.behavior_change_detected && !hasNoData && (
                <div style={{
                    padding: '0.75rem',
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fbbf24',
                    borderRadius: '0.5rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                }}>
                    <AlertCircle size={16} color="#f59e0b" />
                    <div style={{ fontSize: '0.875rem', color: '#92400e' }}>
                        {summary.change_description}
                    </div>
                </div>
            )}

            {!hasNoData && (
            <div style={{ marginBottom: '1rem' }}>
                {summary.activities.map((activity, idx) => (
                    <div key={idx} style={{ marginBottom: '0.75rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div
                                    style={{
                                        width: '12px',
                                        height: '12px',
                                        borderRadius: '50%',
                                        backgroundColor: getActivityColor(activity.label)
                                    }}
                                />
                                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1e293b' }}>
                                    {formatLabel(activity.label)}
                                </span>
                            </div>
                            <div style={{ fontSize: '0.875rem', color: '#64748b' }}>
                                {Math.round(activity.duration_minutes)}m ({activity.percentage}%)
                            </div>
                        </div>
                        <div style={{
                            width: '100%',
                            height: '8px',
                            backgroundColor: '#e2e8f0',
                            borderRadius: '4px',
                            overflow: 'hidden'
                        }}>
                            <div
                                style={{
                                    width: `${activity.percentage}%`,
                                    height: '100%',
                                    backgroundColor: getActivityColor(activity.label),
                                    transition: 'width 0.3s ease'
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
            )}
        </div>
    );
};

export default ActivityTracker;
