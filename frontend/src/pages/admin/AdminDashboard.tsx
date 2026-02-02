import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { useNavigate } from 'react-router-dom';

import { Users, Radio, ShieldAlert, Activity } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface DogData {
    id: number;
    name: string;
    breed: string;
    is_lost: boolean;
    device_id: string;
}



const AdminDashboard: React.FC = () => {
    const [stats, setStats] = useState<any | null>(null);
    const [missingDogs, setMissingDogs] = useState<DogData[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    navigate('/', { replace: true });
                    return;
                }
                const res = await axios.get(`${API_BASE_URL}/api/admin/dashboard`, {
                    headers: { Authorization: `Bearer ${token}` }
                });

                setStats(res.data);

                // Fetch dogs for lost pets check
                const dogsRes = await axios.get(`${API_BASE_URL}/api/dogs`, {
                    params: { limit: 500 },
                    headers: { Authorization: `Bearer ${token}` }
                });
                const dogsList = dogsRes.data?.dogs ?? (Array.isArray(dogsRes.data) ? dogsRes.data : []);
                setMissingDogs(dogsList.filter((d: DogData) => d.is_lost));

            } catch (err) {
                console.error('Error fetching admin stats:', err);
                if (axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
                    navigate('/', { replace: true });
                }
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [navigate]);

    if (loading) return <div>Loading dashboard...</div>;


    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>System Overview</h1>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '1.5rem',
                marginBottom: '3rem',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box'
            }}>
                <StatCard title="Total Users" value={stats?.totalUsers || 0} icon={<Users color="#6366f1" />} color="#e0e7ff" />
                <StatCard title="Active Devices" value={stats?.onlineDevices || 0} total={stats?.totalDevices} icon={<Radio color="#10b981" />} color="#d1fae5" />
                <StatCard title="Critical Alerts (24h)" value={stats?.recentCriticalAlerts || 0} icon={<ShieldAlert color="#ef4444" />} color="#fee2e2" />
                <StatCard title="System Health" value="99.9%" icon={<Activity color="#f59e0b" />} color="#fef3c7" />
            </div>

            {missingDogs.length > 0 && (
                <div style={{
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fee2e2',
                    borderRadius: '1rem',
                    padding: '1.5rem',
                    marginBottom: '3rem',
                    animation: 'pulse-red 2s infinite'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem', color: '#991b1b' }}>
                        <ShieldAlert size={24} />
                        <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>🚨 Missing Pets Reported</h2>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                        {missingDogs.map(dog => (
                            <div key={dog.id} style={{
                                backgroundColor: 'white',
                                padding: '1rem 1.5rem',
                                borderRadius: '0.75rem',
                                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '1.5rem',
                                flex: 1,
                                minWidth: '280px'
                            }}>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ margin: 0, color: '#1e293b' }}>{dog.name}</h4>
                                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#64748b' }}>{dog.breed} • {dog.device_id}</p>
                                </div>
                                <button
                                    onClick={() => navigate(`/location/${dog.id}`)}
                                    style={{
                                        backgroundColor: '#ef4444',
                                        color: 'white',
                                        border: 'none',
                                        padding: '0.5rem 1rem',
                                        borderRadius: '0.5rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        fontSize: '0.85rem'
                                    }}
                                >
                                    Live Track
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}


            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '2rem',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box'
            }}>
                <div style={{
                    backgroundColor: 'white',
                    padding: '2rem',
                    borderRadius: '1rem',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box'
                }}>
                    <h3 style={{ marginTop: 0, marginBottom: '2rem', color: '#1e293b' }}>Weekly Device Activity</h3>
                    <div style={{
                        height: '300px',
                        width: '100%',
                        minWidth: '0', // Fix for flex/grid containers
                        minHeight: '300px',
                        position: 'relative',
                        boxSizing: 'border-box'
                    }}>
                        {stats?.weeklyActivity && stats.weeklyActivity.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats.weeklyActivity} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontSize: 12 }}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: '#64748b', fontSize: 12 }}
                                    />
                                    <Tooltip
                                        cursor={{ fill: '#f1f5f9' }}
                                        contentStyle={{
                                            borderRadius: '0.75rem',
                                            border: 'none',
                                            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'
                                        }}
                                    />
                                    <Bar dataKey="active" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={32} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div style={{
                                height: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#94a3b8',
                                fontSize: '0.9rem'
                            }}>
                                No activity data available for this week.
                            </div>
                        )}
                    </div>

                </div>

                <div style={{ backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '1.5rem', color: '#1e293b' }}>Quick Actions</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <button className="quick-action-btn">Create System Announcement</button>
                        <button className="quick-action-btn">Download Audit Logs</button>
                        <button className="quick-action-btn">Manage Firmware Updates</button>
                    </div>
                </div>
            </div>

            <style>{`
                .quick-action-btn {
                    padding: 1rem;
                    text-align: left;
                    background-color: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 0.5rem;
                    cursor: pointer;
                    font-weight: 500;
                    color: #475569;
                    transition: all 0.2s;
                }
                .quick-action-btn:hover {
                    background-color: #f1f5f9;
                    border-color: #cbd5e1;
                    color: #1e293b;
                }
            `}</style>
        </div>
    );
};

const StatCard = ({ title, value, total, icon, color }: any) => (
    <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
            <div style={{ padding: '0.75rem', borderRadius: '0.75rem', backgroundColor: color }}>
                {icon}
            </div>
            {total && <span style={{ fontSize: '0.75rem', color: '#64748b' }}>of {total} total</span>}
        </div>
        <div>
            <h4 style={{ margin: 0, fontSize: '0.875rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</h4>
            <p style={{ margin: '0.25rem 0 0', fontSize: '2rem', fontWeight: 800, color: '#1e293b' }}>{value}</p>
        </div>
    </div>
);

export default AdminDashboard;
