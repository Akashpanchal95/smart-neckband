import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, Legend
} from 'recharts';
import { Activity, Thermometer, ArrowLeft, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { API_BASE_URL } from '../config';
import EnhancedAnalytics from '../components/EnhancedAnalytics';


interface TrendData {
    heart_rate: number;
    temperature: number;
    timestamp: string;
}

interface BenchmarkData {
    avg_heart_rate: number;
    avg_temperature: number;
    note?: string;
}

const Trends: React.FC = () => {
    const { dogId } = useParams();
    const navigate = useNavigate();
    const [data, setData] = useState<TrendData[]>([]);
    const [benchmarks, setBenchmarks] = useState<BenchmarkData | null>(null);
    const [loading, setLoading] = useState(true);
    const [dogName, setDogName] = useState('');

    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Fetch Dog Details for context
            const dogsRes = await axios.get(`${API_BASE_URL}/api/dogs`, { params: { limit: 500 } });
            const dogsList = dogsRes.data?.dogs ?? (Array.isArray(dogsRes.data) ? dogsRes.data : []);

            const dog = dogsList.find((d: any) => d.id === Number(dogId));
            if (dog) {
                setDogName(dog.name);
                // 2. Fetch Breed Benchmarks
                const benchRes = await axios.get(`${API_BASE_URL}/api/analytics/benchmarks/${dog.breed}`);
                setBenchmarks(benchRes.data);
            }

            // 3. Fetch Trend Data - Use correct endpoint for dog data
            const trendsRes = await axios.get(`${API_BASE_URL}/api/analytics/trends/${dogId}`);
            const formattedData = trendsRes.data.map((d: any) => ({
                ...d,
                time: new Date(d.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                temp: parseFloat(d.temperature)
            }));
            setData(formattedData);
        } catch (err) {
            console.error('Error fetching trend data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [dogId]);

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            return (
                <div style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    padding: '1rem',
                    borderRadius: '1rem',
                    boxShadow: 'var(--shadow-lg)',
                    border: '1px solid #e2e8f0'
                }}>
                    <p style={{ margin: '0 0 0.5rem', fontWeight: 800, color: '#1e293b' }}>{new Date(payload[0].payload.timestamp).toLocaleString()}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <p style={{ margin: 0, color: '#6366f1', fontWeight: 700 }}>Heart Rate: {payload[0].value} BPM</p>
                        <p style={{ margin: 0, color: '#f97316', fontWeight: 700 }}>Temperature: {payload[1].value}°C</p>
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="app-container">
            <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <button
                        onClick={() => navigate('/dashboard')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.875rem',
                            padding: '0.875rem 1.75rem',
                            borderRadius: '1.5rem',
                            backgroundColor: '#6366f1',
                            backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: 800,
                            transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                            boxShadow: '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -4px rgba(99, 102, 241, 0.2)',
                            letterSpacing: '0.01em',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)';
                            e.currentTarget.style.boxShadow = '0 20px 25px -5px rgba(99, 102, 241, 0.4), 0 8px 10px -6px rgba(99, 102, 241, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0) scale(1)';
                            e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(99, 102, 241, 0.3), 0 4px 6px -4px rgba(99, 102, 241, 0.2)';
                        }}
                    >
                        <ArrowLeft size={22} strokeWidth={3} />
                    </button>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.25rem', fontWeight: 900, color: 'var(--primary-color)', letterSpacing: '0.15em', marginBottom: '0.75rem' }}>
                            <Activity size={20} /> NOW WATCHING
                        </div>
                        <h1 style={{ margin: 0, fontSize: '3.25rem', fontWeight: 950, color: '#1e293b', letterSpacing: '-0.04em' }}>
                            {dogName}
                        </h1>
                        <p style={{ margin: 0, color: '#64748b', fontSize: '1.125rem' }}>Deep history & breed benchmarks</p>
                    </div>
                </div>
                <button
                    onClick={fetchData}
                    className="nav-link-btn"
                    style={{ padding: '0.75rem 1.5rem', borderRadius: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                    <RefreshCw size={18} className={loading ? 'spin' : ''} />
                    Refresh
                </button>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '2.5rem' }}>
                {/* Main Trends Chart */}
                <div className="card" style={{ flexDirection: 'column', padding: '2.5rem', borderRadius: '2rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2.5rem' }}>
                        <h3 style={{ margin: 0, fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <Activity color="#6366f1" /> Vital Signs Timeline
                        </h3>
                    </div>

                    <div style={{ height: '500px', width: '100%' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data}>
                                <defs>
                                    <linearGradient id="colorHr" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="time"
                                    stroke="#94a3b8"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={30}
                                />
                                <YAxis
                                    yAxisId="left"
                                    stroke="#6366f1"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    unit="bpm"
                                />
                                <YAxis
                                    yAxisId="right"
                                    orientation="right"
                                    stroke="#f97316"
                                    fontSize={12}
                                    tickLine={false}
                                    axisLine={false}
                                    unit="°C"
                                    domain={['dataMin - 1', 'dataMax + 1']}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend verticalAlign="top" height={36} />
                                <Area
                                    yAxisId="left"
                                    type="monotone"
                                    dataKey="heart_rate"
                                    name="Heart Rate"
                                    stroke="#6366f1"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorHr)"
                                />
                                <Area
                                    yAxisId="right"
                                    type="monotone"
                                    dataKey="temp"
                                    name="Temperature"
                                    stroke="#f97316"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorTemp)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Benchmark Sidebar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                    <div className="card" style={{ flexDirection: 'column', padding: '2rem', borderRadius: '2rem', backgroundColor: '#fcfdff' }}>
                        <h4 style={{ margin: '0 0 1.5rem', color: '#1e293b', fontWeight: 800, fontSize: '1.25rem' }}>Breed Benchmarks</h4>
                        {benchmarks ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Avg. Heart Rate</span>
                                        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b' }}>{Math.round(benchmarks.avg_heart_rate)} BPM</span>
                                    </div>
                                    <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${(benchmarks.avg_heart_rate / 150) * 100}%`, height: '100%', backgroundColor: '#6366f1' }} />
                                    </div>
                                </div>
                                <div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                        <span style={{ fontSize: '0.875rem', color: '#64748b' }}>Avg. Temperature</span>
                                        <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#1e293b' }}>{Number(benchmarks.avg_temperature).toFixed(1)}°C</span>
                                    </div>
                                    <div style={{ height: '8px', backgroundColor: '#f1f5f9', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ width: `${(benchmarks.avg_temperature / 42) * 100}%`, height: '100%', backgroundColor: '#f97316' }} />
                                    </div>
                                </div>
                                {benchmarks.note && (
                                    <p style={{ margin: 0, fontSize: '0.75rem', fontStyle: 'italic', color: '#94a3b8' }}>
                                        * {benchmarks.note}
                                    </p>
                                )}
                            </div>
                        ) : (
                            <p style={{ color: '#64748b' }}>Calculating benchmarks...</p>
                        )}
                    </div>

                    <div className="card" style={{ flexDirection: 'column', padding: '2rem', borderRadius: '2rem', background: 'rgba(99, 102, 241, 0.03)', border: '1px solid rgba(99, 102, 241, 0.1)' }}>
                        <h4 style={{ margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4338ca' }}>
                            <Thermometer size={18} /> Quick Insight
                        </h4>
                        <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b', lineHeight: '1.5' }}>
                            Resting heart rate for adult dogs typically range from 60 to 140 bpm. Smaller breeds tend to have higher rates.
                        </p>
                    </div>
                </div>
            </div>

            {/* Enhanced Analytics Section */}
            {dogId && (
                <div style={{ marginTop: '3rem' }}>
                    <EnhancedAnalytics dogId={Number(dogId)} />
                </div>
            )}
        </div>
    );
};

export default Trends;
