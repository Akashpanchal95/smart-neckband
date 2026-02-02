import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

import { Info, Smartphone, Check, Dog, Loader2, Sparkles, PlusCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface Device {
    id: string;
    status: string;
}

interface DogRegistrationProps {
    onSuccess: () => void;
}

const DogRegistration: React.FC<DogRegistrationProps> = ({ onSuccess }) => {
    const [name, setName] = useState('');
    const [breed, setBreed] = useState('');
    const [deviceId, setDeviceId] = useState('');
    const [availableDevices, setAvailableDevices] = useState<Device[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const [addNewDevice, setAddNewDevice] = useState(false);

    useEffect(() => {
        axios.get(`${API_BASE_URL}/api/devices/available`)
            .then(res => setAvailableDevices(res.data))
            .catch(err => console.error('Error fetching available devices:', err));
    }, []);


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await axios.post(`${API_BASE_URL}/api/dogs`, {
                name,
                breed,
                device_id: deviceId.trim() || null
            });
            toast.success(`Welcome ${name} to the pack!`);
            setSuccess(true);
            setTimeout(() => {
                onSuccess();
            }, 1500);
        } catch (err: any) {
            console.error('[Registration Error]', err);
            const errorMsg = err.response?.data?.error || err.message || 'Failed to register pet';
            toast.error(errorMsg);
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="app-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '75vh' }}>
                <div className="card" style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    padding: '5rem 4rem',
                    maxWidth: '600px',
                    width: '90%',
                    borderRadius: '2.5rem',
                    boxShadow: '0 25px 50px -12px rgba(99, 102, 241, 0.25)',
                    border: '1px solid rgba(99, 102, 241, 0.1)',
                    backgroundColor: 'white'
                }}>
                    <div className="icon-wrapper icon-green" style={{
                        marginBottom: '2.5rem',
                        width: '100px',
                        height: '100px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}>
                        <Check size={48} strokeWidth={3} />
                    </div>

                    <h2 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '1rem', color: '#1e293b', letterSpacing: '-0.02em' }}>
                        Welcome to the Pack!
                    </h2>

                    <p style={{ fontSize: '1.5rem', color: '#64748b', lineHeight: '1.6', marginBottom: '3.5rem', marginTop: 0 }}>
                        <span style={{ display: 'block', fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '0.5rem' }}>{name}</span>
                        is now officially registered and ready for tracking.
                    </p>

                    <button
                        onClick={() => {
                            setName('');
                            setBreed('');
                            setDeviceId('');
                            setSuccess(false);
                            setLoading(false);
                        }}
                        className="btn-premium"
                        style={{ padding: '1.125rem 3.5rem', width: 'fit-content' }}
                    >
                        <PlusCircle size={22} /> Onboard Another Pet
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="app-container">
            <header style={{ marginBottom: '3rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem' }}>
                <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 800 }}>Onboard New Pet</h1>
            </header>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
                <form onSubmit={handleSubmit} className="card" style={{
                    flexDirection: 'column',
                    padding: '3rem 4rem',
                    gap: '2.5rem',
                    borderRadius: '2.5rem',
                    boxShadow: 'var(--shadow-lg)',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'rgba(255, 255, 255, 0.8)',
                    backdropFilter: 'blur(20px)',
                    maxWidth: '700px',
                    width: '100%'
                }}>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem' }}>
                        <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <label className="stat-label" style={{ fontSize: '1.125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#334155' }}>
                                <Dog size={20} /> Dog Name
                            </label>
                            <input
                                type="text"
                                className="input-premium"
                                placeholder="e.g. Max"
                                style={{ padding: '1rem 1.25rem', fontSize: '1rem' }}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <label className="stat-label" style={{ fontSize: '1.125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#334155' }}>
                                <Smartphone size={20} /> Breed
                            </label>
                            <input
                                type="text"
                                className="input-premium"
                                placeholder="e.g. Golden Retriever"
                                style={{ padding: '1rem 1.25rem', fontSize: '1rem' }}
                                value={breed}
                                onChange={(e) => setBreed(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: '2rem' }}>
                            <label className="stat-label" style={{ fontSize: '1.125rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.625rem', color: '#334155' }}>
                                <Smartphone size={20} /> Smart Neckband ID
                            </label>
                            <button
                                type="button"
                                onClick={() => {
                                    setAddNewDevice(!addNewDevice);
                                    setDeviceId('');
                                }}
                                className="nav-link-btn"
                                style={{
                                    backgroundColor: 'rgba(99, 102, 241, 0.08)',
                                    border: '1px solid rgba(99, 102, 241, 0.15)',
                                    color: 'var(--primary-hover)',
                                    fontSize: '1rem',
                                    fontWeight: 700,
                                    padding: '0.625rem 1.25rem',
                                    borderRadius: '1.25rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem'
                                }}
                            >
                                <Sparkles size={14} />
                                {addNewDevice ? 'Choose Existing' : 'Register New ID'}
                            </button>
                        </div>

                        <div style={{ position: 'relative' }}>
                            {addNewDevice ? (
                                <input
                                    type="text"
                                    className="input-premium"
                                    placeholder="Enter hardware ID (e.g. device_101)"
                                    style={{ padding: '1rem 1.25rem', fontSize: '1rem', borderStyle: 'dashed' }}
                                    value={deviceId}
                                    onChange={(e) => setDeviceId(e.target.value)}
                                    required
                                />
                            ) : (
                                <select
                                    className="input-premium"
                                    style={{ padding: '1rem 1.25rem', fontSize: '1rem', cursor: 'pointer' }}
                                    value={deviceId}
                                    onChange={(e) => setDeviceId(e.target.value)}
                                >
                                    <option value="">No device assigned (optional)</option>
                                    {availableDevices.map(dev => (
                                        <option key={dev.id} value={dev.id}>{dev.id}</option>
                                    ))}
                                </select>
                            )}
                            {!addNewDevice && availableDevices.length === 0 && (
                                <p style={{ fontSize: '0.8125rem', color: '#f97316', marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
                                    <Info size={14} /> All pre-configured units are currently in use.
                                </p>
                            )}
                        </div>
                    </div>

                    {error && (
                        <div style={{
                            color: '#ef4444',
                            backgroundColor: '#fee2e2',
                            padding: '1.25rem',
                            borderRadius: '1.25rem',
                            fontSize: '0.875rem',
                            fontWeight: 600,
                            textAlign: 'center',
                            border: '1px solid #fecaca'
                        }}>
                            {error}
                        </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>
                        <button
                            type="submit"
                            className="btn-premium"
                            style={{
                                paddingLeft: '4rem',
                                paddingRight: '4rem'
                            }}
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="spin" size={20} /> : <Sparkles size={20} />}
                            {loading ? 'Processing...' : 'Register'}
                        </button>

                        <div style={{
                            padding: '1rem 1.5rem',
                            backgroundColor: '#f8fafc',
                            borderRadius: '1.25rem',
                            border: '1px solid #f1f5f9',
                            display: 'flex',
                            gap: '0.75rem',
                            alignItems: 'center',
                            width: '100%',
                            maxWidth: '500px'
                        }}>
                            <Info size={18} style={{ color: '#94a3b8', flexShrink: 0 }} />
                            <p style={{ margin: 0, fontSize: '0.8125rem', color: '#64748b', lineHeight: '1.5' }}>
                                Hardware mapping can also be managed later from the <strong>Pack List</strong> section.
                            </p>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default DogRegistration;
