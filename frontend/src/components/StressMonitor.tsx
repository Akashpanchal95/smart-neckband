import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import { AlertTriangle, TrendingUp, Activity, Heart, Info } from 'lucide-react';
import toast from 'react-hot-toast';

interface StressEvent {
    id: number;
    stress_score: number;
    stress_level: 'low' | 'medium' | 'high';
    insight: string;
    contributing_factors?: any;
    timestamp: string;
}

interface StressMonitorProps {
    dogId: number;
}

const StressMonitor: React.FC<StressMonitorProps> = ({ dogId }) => {
    const [currentStress, setCurrentStress] = useState<StressEvent | null>(null);
    const [trend, setTrend] = useState<StressEvent[]>([]);
    const [baseline, setBaseline] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const analyzeStress = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/health/stress/${dogId}/analyze`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.data?.noData === true) {
                setCurrentStress(null);
            } else {
                setCurrentStress(res.data);
            }
        } catch (err: any) {
            if (err.response?.status !== 404) {
                console.error('Error analyzing stress:', err);
            }
            setCurrentStress(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!dogId) return;

        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch baseline
        axios.get(`${API_BASE_URL}/api/health/stress/${dogId}/baseline`, { headers })
            .then(res => setBaseline(res.data))
            .catch(err => {
                console.error('Error fetching baseline:', err);
                // Set default baseline if fetch fails
                setBaseline({ baseline_heart_rate: 80, baseline_temperature: 38.5, baseline_hrv_ms: 50 });
            });

        // Fetch trend (limit to 7 days to prevent memory issues)
        axios.get(`${API_BASE_URL}/api/health/stress/${dogId}/trend?days=7`, { headers })
            .then(res => {
                // Limit to last 100 items on frontend as well for safety
                setTrend(res.data.slice(0, 100));
            })
            .catch(err => {
                console.error('Error fetching trend:', err);
                setTrend([]);
            });

        // Initial analysis
        analyzeStress();
        
        // Auto-analyze every 10 minutes (reduced frequency to prevent memory buildup)
        // Only analyze if not already loading and component is still mounted
        const interval = setInterval(() => {
            if (!loading) {
                analyzeStress();
            }
        }, 10 * 60 * 1000); // Changed from 5 minutes to 10 minutes
        return () => clearInterval(interval);
    }, [dogId]);

    const getStressColor = (level: string) => {
        switch (level) {
            case 'high': return '#ef4444';
            case 'medium': return '#f59e0b';
            case 'low': return '#10b981';
            default: return '#6b7280';
        }
    };

    const getStressIcon = (level: string) => {
        switch (level) {
            case 'high': return <AlertTriangle size={24} />;
            case 'medium': return <TrendingUp size={24} />;
            case 'low': return <Activity size={24} />;
            default: return <Info size={24} />;
        }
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
                    <Heart size={20} />
                    Stress Monitor
                </h3>
                <button
                    onClick={analyzeStress}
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
                    {loading ? 'Analyzing...' : 'Analyze Now'}
                </button>
            </div>

            {currentStress && (
                <div style={{
                    padding: '1rem',
                    borderRadius: '0.75rem',
                    backgroundColor: `${getStressColor(currentStress.stress_level)}15`,
                    border: `2px solid ${getStressColor(currentStress.stress_level)}`,
                    marginBottom: '1rem'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                        <div style={{ color: getStressColor(currentStress.stress_level) }}>
                            {getStressIcon(currentStress.stress_level)}
                        </div>
                        <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '0.25rem' }}>
                                Current Stress Level
                            </div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: getStressColor(currentStress.stress_level), textTransform: 'uppercase' }}>
                                {currentStress.stress_level}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '2rem', fontWeight: 800, color: getStressColor(currentStress.stress_level) }}>
                                {currentStress.stress_score.toFixed(0)}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Score</div>
                        </div>
                    </div>
                    <div style={{ fontSize: '0.9rem', color: '#475569', lineHeight: '1.5' }}>
                        {currentStress.insight}
                    </div>
                    {currentStress.contributing_factors && Object.keys(currentStress.contributing_factors).length > 0 && (
                        <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: '0.5rem' }}>Contributing Factors:</div>
                            {Object.entries(currentStress.contributing_factors).map(([key, value]) => (
                                <div key={key} style={{ fontSize: '0.75rem', color: '#475569' }}>
                                    • {key.replace(/_/g, ' ')}: {String(value)}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {baseline && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                    gap: '1rem',
                    marginBottom: '1rem',
                    padding: '1rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '0.75rem'
                }}>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Baseline HR</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>{baseline.baseline_heart_rate} BPM</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Baseline Temp</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>{baseline.baseline_temperature}°C</div>
                    </div>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: '0.25rem' }}>Baseline HRV</div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b' }}>{baseline.baseline_hrv_ms} ms</div>
                    </div>
                </div>
            )}

            {trend.length > 0 && (
                <div>
                    <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#475569', marginBottom: '0.75rem' }}>7-Day Trend</div>
                    <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                        {trend.slice(0, 7).reverse().map((event, idx) => (
                            <div
                                key={event.id}
                                style={{
                                    minWidth: '60px',
                                    padding: '0.75rem',
                                    backgroundColor: `${getStressColor(event.stress_level)}15`,
                                    borderRadius: '0.5rem',
                                    textAlign: 'center'
                                }}
                            >
                                <div style={{ fontSize: '1.25rem', fontWeight: 700, color: getStressColor(event.stress_level) }}>
                                    {event.stress_score.toFixed(0)}
                                </div>
                                <div style={{ fontSize: '0.625rem', color: '#64748b', marginTop: '0.25rem' }}>
                                    {new Date(event.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default StressMonitor;
