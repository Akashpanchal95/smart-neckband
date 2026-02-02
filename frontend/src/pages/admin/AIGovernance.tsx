import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { Brain, Settings2, BarChart3 } from 'lucide-react';
import toast from 'react-hot-toast';

interface ModelConfig {
    id: number;
    model_name: string;
    version: string;
    parameters: any;
    is_active: boolean;
}

interface BreedThreshold {
    id: number;
    breed_name: string;
    min_heart_rate: number;
    max_heart_rate: number;
    avg_activity_level: number;
}

const AIGovernance: React.FC = () => {
    const [configs, setConfigs] = useState<ModelConfig[]>([]);
    const [thresholds, setThresholds] = useState<BreedThreshold[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            const [configRes, thresholdRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/admin/ai/configs`, { headers: { Authorization: `Bearer ${token}` } }),
                axios.get(`${API_BASE_URL}/api/admin/ai/thresholds`, { headers: { Authorization: `Bearer ${token}` } })
            ]);
            setConfigs(configRes.data);
            setThresholds(thresholdRes.data);
        } catch (err) {
            toast.error('Failed to load AI governance data');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const updateThreshold = async (id: number, data: any) => {
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/admin/ai/thresholds/${id}`, data, {
                headers: { Authorization: `Bearer ${token}` }
            });
            toast.success('Threshold updated');
            fetchData();
        } catch (err) {
            toast.error('Update failed');
        }
    };

    if (loading) return <div>Analyzing AI infrastructure...</div>;

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>AI & ML Governance</h1>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* Model Controls */}
                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                        <Brain size={24} color="#6366f1" />
                        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Active Models</h2>
                    </div>
                    {configs.map(config => (
                        <div key={config.id} style={{ padding: '1rem', border: '1px solid #f1f5f9', borderRadius: '0.75rem', marginBottom: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <span style={{ fontWeight: 700, color: '#1e293b' }}>{config.model_name}</span>
                                <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>v{config.version}</span>
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '1rem' }}>
                                Parameters: {JSON.stringify(config.parameters)}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: config.is_active ? '#16a34a' : '#cbd5e1' }} />
                                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: config.is_active ? '#16a34a' : '#64748b' }}>
                                    {config.is_active ? 'Healthy & Running' : 'Disabled'}
                                </span>
                            </div>
                        </div>
                    ))}
                    {!configs.length && <p style={{ color: '#94a3b8', textAlign: 'center' }}>No models registered yet.</p>}
                </div>

                {/* Breed Thresholds */}
                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                        <Settings2 size={24} color="#6366f1" />
                        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Breed Benchmarks</h2>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {thresholds.map(t => (
                            <div key={t.id} style={{ padding: '1rem', backgroundColor: '#f8fafc', borderRadius: '0.75rem' }}>
                                <div style={{ fontWeight: 700, marginBottom: '1rem', color: '#334155' }}>{t.breed_name}</div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b' }}>Heart Rate Max (bpm)</label>
                                        <input
                                            type="number"
                                            defaultValue={t.max_heart_rate}
                                            onBlur={(e) => updateThreshold(t.id, { max_heart_rate: parseInt(e.target.value) })}
                                            style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #cbd5e1' }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ fontSize: '0.75rem', color: '#64748b' }}>Activity Level (0-10)</label>
                                        <input
                                            type="number"
                                            step="0.1"
                                            defaultValue={t.avg_activity_level}
                                            onBlur={(e) => updateThreshold(t.id, { avg_activity_level: parseFloat(e.target.value) })}
                                            style={{ width: '100%', padding: '0.4rem', borderRadius: '0.4rem', border: '1px solid #cbd5e1' }}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Metrics Placeholder */}
            <div style={{ marginTop: '2rem', backgroundColor: '#1e293b', padding: '2rem', borderRadius: '1rem', color: 'white' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
                    <BarChart3 size={24} color="#818cf8" />
                    <h2 style={{ margin: 0 }}>Model Performance & Drift</h2>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '2rem', textAlign: 'center' }}>
                    <div>
                        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Anomaly Precision</p>
                        <p style={{ margin: '0.5rem 0 0', fontSize: '1.5rem', fontWeight: 800, color: '#4ade80' }}>94.2%</p>
                    </div>
                    <div>
                        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Inference Latency</p>
                        <p style={{ margin: '0.5rem 0 0', fontSize: '1.5rem', fontWeight: 800 }}>12ms</p>
                    </div>
                    <div>
                        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Data Drift (24h)</p>
                        <p style={{ margin: '0.5rem 0 0', fontSize: '1.5rem', fontWeight: 800, color: '#facc15' }}>0.04</p>
                    </div>
                    <div>
                        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Retraining Status</p>
                        <p style={{ margin: '0.5rem 0 0', fontSize: '1.5rem', fontWeight: 800, color: '#38bdf8' }}>Idle</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AIGovernance;
