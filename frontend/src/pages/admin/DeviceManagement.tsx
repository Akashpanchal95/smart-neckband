import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';

import { Battery, Info } from 'lucide-react';
import toast from 'react-hot-toast';

interface DeviceData {
    id: string;
    status: string;
    dog_name: string | null;
    last_seen: string | null;
    battery_level: number;
    firmware_version: string;
    error_state: string | null;
}


const DeviceManagement: React.FC = () => {
    const [devices, setDevices] = useState<DeviceData[]>([]);
    const [unassignedDogs, setUnassignedDogs] = useState<{ id: number, name: string }[]>([]);
    const [assigningTo, setAssigningTo] = useState<string | null>(null);
    const [selectedDogId, setSelectedDogId] = useState<string>("");


    const fetchDevices = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/devices`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setDevices(res.data);

            const dogsRes = await axios.get(`${API_BASE_URL}/api/admin/dogs/unassigned`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setUnassignedDogs(dogsRes.data);
        } catch (err) {
            toast.error('Failed to load devices/dogs');
        }
    };


    useEffect(() => {
        fetchDevices();
    }, []);

    const unassignDevice = async (id: string) => {
        if (!window.confirm(`Unassign device ${id} from its current pet?`)) return;

        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/admin/devices/${id}/assign`,
                { dog_id: null },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success('Device unassigned');
            fetchDevices();
        } catch (err) {
            toast.error('Failed to unassign device');
        }
    };

    const assignDevice = async (deviceId: string) => {
        if (!selectedDogId) return;
        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/admin/devices/${deviceId}/assign`,
                { dog_id: Number(selectedDogId) },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            toast.success('Device assigned');
            setAssigningTo(null);
            setSelectedDogId("");
            fetchDevices();
        } catch (err) {
            toast.error('Failed to assign device');
        }
    };

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>Device Monitor</h1>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: '1.5rem',
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box'
            }}>
                {devices.map(device => (
                    <div key={device.id} style={{
                        backgroundColor: 'white',
                        borderRadius: '1rem',
                        padding: '1.5rem',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                        border: '1px solid #e2e8f0'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b' }}>{device.id}</h3>
                                <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                                    {device.dog_name ? `Assigned to: ${device.dog_name}` : 'Unassigned'}
                                </p>
                            </div>
                            <div style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '1rem',
                                fontSize: '0.75rem',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                backgroundColor: device.status === 'active' ? '#ecfdf5' : '#fef2f2',
                                color: device.status === 'active' ? '#059669' : '#dc2626'
                            }}>
                                {device.status === 'active' ? 'ONLINE' : 'OFFLINE'}
                            </div>
                        </div>

                        {device.error_state && (
                            <div style={{
                                backgroundColor: '#fff7ed',
                                border: '1px solid #ffedd5',
                                borderRadius: '0.5rem',
                                padding: '0.5rem 0.75rem',
                                color: '#9a3412',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                marginBottom: '1rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <Info size={14} /> {device.error_state}
                            </div>
                        )}


                        <div style={{ paddingTop: '1rem', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Battery size={16} /> Battery
                                </span>
                                <span style={{ fontWeight: 600, color: device.battery_level < 20 ? '#ef4444' : '#1e293b' }}>
                                    {device.battery_level}%
                                </span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                                <span style={{ color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Info size={16} /> Firmware
                                </span>
                                <span style={{ fontWeight: 500 }}>v{device.firmware_version}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.9rem' }}>
                                <span style={{ color: '#64748b' }}>Last Seen</span>
                                <span style={{ fontSize: '0.85rem' }}>
                                    {device.last_seen ? new Date(device.last_seen).toLocaleString() : 'Never'}
                                </span>
                            </div>
                        </div>

                        {device.dog_name ? (

                            <button
                                onClick={() => unassignDevice(device.id)}
                                style={{
                                    width: '100%',
                                    marginTop: '1.25rem',
                                    padding: '0.6rem',
                                    backgroundColor: 'white',
                                    border: '1px solid #e2e8f0',
                                    borderRadius: '0.5rem',
                                    color: '#64748b',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.borderColor = '#fca5a5'; }}
                                onMouseOut={(e) => { e.currentTarget.style.backgroundColor = 'white'; e.currentTarget.style.color = '#64748b'; e.currentTarget.style.borderColor = '#e2e8f0'; }}
                            >
                                Unassign Device
                            </button>
                        ) : (
                            <div style={{ marginTop: '1.25rem' }}>
                                {assigningTo === device.id ? (
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <select
                                            value={selectedDogId}
                                            onChange={(e) => setSelectedDogId(e.target.value)}
                                            style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid #e2e8f0' }}
                                        >
                                            <option value="">Select Pet...</option>
                                            {unassignedDogs.map(dog => (
                                                <option key={dog.id} value={dog.id}>{dog.name}</option>
                                            ))}
                                        </select>
                                        <button
                                            onClick={() => assignDevice(device.id)}
                                            disabled={!selectedDogId}
                                            style={{ padding: '0.5rem 1rem', backgroundColor: '#6366f1', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}
                                        >
                                            Link
                                        </button>
                                        <button
                                            onClick={() => setAssigningTo(null)}
                                            style={{ padding: '0.5rem', backgroundColor: '#f1f5f9', border: 'none', borderRadius: '0.5rem', cursor: 'pointer' }}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setAssigningTo(device.id)}
                                        style={{
                                            width: '100%',
                                            padding: '0.6rem',
                                            backgroundColor: '#6366f1',
                                            border: 'none',
                                            borderRadius: '0.5rem',
                                            color: 'white',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            cursor: 'pointer'
                                        }}
                                    >
                                        Assign to Pet
                                    </button>
                                )}
                            </div>
                        )}
                    </div>


                ))}
            </div>
        </div>
    );
};

export default DeviceManagement;
