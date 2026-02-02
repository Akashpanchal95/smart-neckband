import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { TrendingUp, Activity, Thermometer, Clock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface AnalyticsSummary {
    period_days: number;
    stats: {
        total_readings: number;
        avg_heart_rate: number;
        min_heart_rate: number;
        max_heart_rate: number;
        avg_temperature: number;
        min_temperature: number;
        max_temperature: number;
        active_days: number;
    };
    activity_distribution: Array<{
        name: string;
        count: number;
        percentage: number;
    }>;
    hourly_patterns: Array<{
        hour: number;
        avg_hr: number;
        avg_temp: number;
    }>;
}

interface ComparisonData {
    current_period: any;
    previous_period: any;
    changes: {
        heart_rate_change: number | null;
        temperature_change: number | null;
    };
}

interface EnhancedAnalyticsProps {
    dogId: number;
}

const COLORS = ['#6366f1', '#f97316', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4'];

const EnhancedAnalytics: React.FC<EnhancedAnalyticsProps> = ({ dogId }) => {
    const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
    const [comparison, setComparison] = useState<ComparisonData | null>(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState(7);

    const fetchAnalytics = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = { Authorization: `Bearer ${token}` };

            const [summaryRes, comparisonRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/analytics/summary/${dogId}?days=${period}`, { headers }),
                axios.get(`${API_BASE_URL}/api/analytics/comparison/${dogId}?period=${period}`, { headers })
            ]);

            setSummary(summaryRes.data);
            setComparison(comparisonRes.data);
        } catch (err: any) {
            console.error('Error fetching analytics:', err);
            toast.error(err.response?.data?.error || 'Failed to load analytics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!dogId) return;
        fetchAnalytics();
    }, [dogId, period]);

    if (loading) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                Loading analytics...
            </div>
        );
    }

    if (!summary) {
        return (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>
                No analytics data available
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Period Selector */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#1e293b' }}>
                    Comprehensive Analytics
                </h3>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                    {[7, 14, 30].map(days => (
                        <button
                            key={days}
                            onClick={() => setPeriod(days)}
                            style={{
                                padding: '0.5rem 1rem',
                                borderRadius: '0.5rem',
                                border: period === days ? '2px solid #6366f1' : '1px solid #e2e8f0',
                                backgroundColor: period === days ? '#6366f1' : 'white',
                                color: period === days ? 'white' : '#1e293b',
                                cursor: 'pointer',
                                fontWeight: 600
                            }}
                        >
                            {days} Days
                        </button>
                    ))}
                </div>
            </div>

            {/* Stats Overview */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <Activity size={20} color="#6366f1" />
                        <span style={{ fontSize: '1.5rem', color: '#64748b' }}>Avg Heart Rate</span>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>
                        {Math.round(summary.stats.avg_heart_rate || 0)} BPM
                    </div>
                    {comparison?.changes.heart_rate_change !== null && (
                        <div style={{ fontSize: '0.75rem', color: (comparison?.changes.heart_rate_change ?? 0) > 0 ? '#ef4444' : '#10b981', marginTop: '0.25rem' }}>
                            {(comparison?.changes.heart_rate_change ?? 0) > 0 ? '↑' : '↓'} {Math.abs(comparison?.changes.heart_rate_change ?? 0)}%
                        </div>
                    )}
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <Thermometer size={20} color="#f97316" />
                        <span style={{ fontSize: '1.5rem', color: '#64748b' }}>Avg Temperature</span>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>
                        {Number(summary.stats.avg_temperature || 0).toFixed(1)}°C
                    </div>
                    {comparison?.changes.temperature_change !== null && (
                        <div style={{ fontSize: '0.75rem', color: (comparison?.changes.temperature_change ?? 0) > 0 ? '#ef4444' : '#10b981', marginTop: '0.25rem' }}>
                            {(comparison?.changes.temperature_change ?? 0) > 0 ? '↑' : '↓'} {Math.abs(comparison?.changes.temperature_change ?? 0)}%
                        </div>
                    )}
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <Clock size={20} color="#10b981" />
                        <span style={{ fontSize: '1.5rem', color: '#64748b' }}>Total Readings</span>
                    </div>
                    <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>
                        {summary.stats.total_readings || 0}
                    </div>
                    <div style={{ fontSize: '1rem', color: '#64748b', marginTop: '0.25rem' }}>
                        {summary.stats.active_days || 0} active days
                    </div>
                </div>

                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <TrendingUp size={20} color="#8b5cf6" />
                        <span style={{ fontSize: '1.5rem', color: '#64748b' }}>HR Range</span>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e293b' }}>
                        {summary.stats.min_heart_rate || 0} - {summary.stats.max_heart_rate || 0} BPM
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '1.5rem' }}>
                {/* Activity Distribution */}
                {summary.activity_distribution.length > 0 && (
                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                        <h4 style={{ margin: '0 0 1.5rem', fontSize: '1.125rem', fontWeight: 700, color: '#1e293b' }}>
                            Activity Distribution
                        </h4>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={summary.activity_distribution}
                                    cx="50%"
                                    cy="50%"
                                    nameKey="name"
                                    labelLine={false}
                                    label={({ name, percent = 0 }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="count"
                                >
                                    {summary.activity_distribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}

                {/* Hourly Patterns */}
                {summary.hourly_patterns.length > 0 && (
                    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                        <h4 style={{ margin: '0 0 1.5rem', fontSize: '1.125rem', fontWeight: 700, color: '#1e293b' }}>
                            Hourly Patterns
                        </h4>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={summary.hourly_patterns}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="hour" />
                                <YAxis yAxisId="left" />
                                <YAxis yAxisId="right" orientation="right" />
                                <Tooltip />
                                <Legend />
                                <Bar yAxisId="left" dataKey="avg_hr" fill="#6366f1" name="Avg HR (BPM)" />
                                <Bar yAxisId="right" dataKey="avg_temp" fill="#f97316" name="Avg Temp (°C)" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>
        </div>
    );
};

export default EnhancedAnalytics;
