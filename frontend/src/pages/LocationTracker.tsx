
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { ArrowLeft, RefreshCw, AlertTriangle, ShieldCheck, MapPin } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import toast from 'react-hot-toast';

// Fix Leaflet marker icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface DogDetails {
    id: number;
    name: string;
    breed: string;
    is_lost: boolean;
    device_id: string;
}

interface LocationData {
    latitude: number;
    longitude: number;
    timestamp: string;
}

const LocationTracker: React.FC = () => {
    const { dogId } = useParams();
    const navigate = useNavigate();
    const [dog, setDog] = useState<DogDetails | null>(null);
    const [location, setLocation] = useState<LocationData | null>(null);
    const [loading, setLoading] = useState(true);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const fetchDogAndLocation = async () => {
        setLoading(true);
        try {
            // 1. Fetch Dog Details
            const token = localStorage.getItem('token');
            const dogsRes = await axios.get(`${API_BASE_URL}/api/dogs`, {
                params: { limit: 500 },
                headers: { Authorization: `Bearer ${token}` }
            });
            const dogsList = dogsRes.data?.dogs ?? (Array.isArray(dogsRes.data) ? dogsRes.data : []);
            const foundDog = dogsList.find((d: any) => d.id === Number(dogId));

            if (foundDog) {
                setDog(foundDog);

                // 2. Fetch Latest Location Data - CRITICAL: use device_id, not dogId
                const deviceIdToFetch = foundDog.device_id;
                if (!deviceIdToFetch) {
                    toast.error('No device assigned to this pet');
                    setLoading(false);
                    return;
                }

                const dataRes = await axios.get(`${API_BASE_URL}/api/devices/${deviceIdToFetch}/data?limit=1`, {
                    headers: { Authorization: `Bearer ${token}` }
                });



                if (dataRes.data && dataRes.data.length > 0) {
                    setLocation({
                        latitude: parseFloat(dataRes.data[0].latitude),
                        longitude: parseFloat(dataRes.data[0].longitude),
                        timestamp: dataRes.data[0].timestamp
                    });
                }
            } else {
                toast.error('Dog not found');
                navigate('/dashboard');
            }
        } catch (err) {
            console.error('Error fetching data:', err);
            toast.error('Failed to load tracking data');
        } finally {
            setLoading(false);
        }
    };

    const toggleLostMode = async () => {
        if (!dog) return;

        setUpdatingStatus(true);
        const newStatus = !dog.is_lost;

        try {
            const token = localStorage.getItem('token');
            await axios.patch(`${API_BASE_URL}/api/dogs/${dog.id}/status`, {
                is_lost: newStatus
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });



            setDog(prev => prev ? { ...prev, is_lost: newStatus } : null);

            if (newStatus) {
                toast.error('ACTIVATED LOST MODE! Tracking frequency increased.', {
                    icon: '🚨',
                    style: {
                        borderRadius: '10px',
                        background: '#FEF2F2',
                        color: '#991B1B',
                    },
                });
            } else {
                toast.success('Marked as Safe.', {
                    icon: '🛡️',
                    style: {
                        borderRadius: '10px',
                        background: '#ECFDF5',
                        color: '#065F46',
                    },
                });
            }
        } catch (err) {
            console.error('Error updating status:', err);
            toast.error('Failed to update status');
        } finally {
            setUpdatingStatus(false);
        }
    };

    useEffect(() => {
        fetchDogAndLocation();

        // Auto-refresh location if in lost mode
        const interval = setInterval(() => {
            if (dog?.is_lost) {
                fetchDogAndLocation();
            }
        }, 10000); // 10 seconds

        return () => clearInterval(interval);
    }, [dogId, dog?.is_lost]);

    // SF default if no location
    const position: [number, number] = location
        ? [location.latitude, location.longitude]
        : [37.7749, -122.4194];

    return (
        <div className="app-container">
            <header style={{
                marginBottom: '2rem',
                borderBottom: '1px solid var(--border-color)',
                paddingBottom: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <button
                        onClick={() => navigate('/dashboard')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.875rem',
                            padding: '0.875rem 1.75rem',
                            borderRadius: '1.5rem',
                            backgroundColor: '#fff',
                            color: '#64748b',
                            border: '1px solid #e2e8f0',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: 700,
                            transition: 'all 0.2s',
                        }}
                    >
                        <ArrowLeft size={20} /> Back
                    </button>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                            {dog?.is_lost ? (
                                <span style={{
                                    backgroundColor: '#FEF2F2', color: '#DC2626',
                                    padding: '0.25rem 0.75rem', borderRadius: '1rem',
                                    fontSize: '0.875rem', fontWeight: 800,
                                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    border: '1px solid #FCA5A5'
                                }}>
                                    <AlertTriangle size={14} fill="currentColor" /> LOST MODE ACTIVE
                                </span>
                            ) : (
                                <span style={{
                                    backgroundColor: '#ECFDF5', color: '#059669',
                                    padding: '0.25rem 0.75rem', borderRadius: '1rem',
                                    fontSize: '0.875rem', fontWeight: 800,
                                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                                    border: '1px solid #6EE7B7'
                                }}>
                                    <ShieldCheck size={14} /> SAFE & SECURE
                                </span>
                            )}
                        </div>
                        <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 900, color: '#1e293b' }}>
                            Tracking {dog?.name}
                        </h1>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        onClick={toggleLostMode}
                        disabled={updatingStatus}
                        style={{
                            padding: '1rem 2rem',
                            borderRadius: '1.5rem',
                            backgroundColor: dog?.is_lost ? '#10B981' : '#EF4444',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: 800,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.75rem',
                            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                            opacity: updatingStatus ? 0.7 : 1
                        }}
                    >
                        {dog?.is_lost ? (
                            <>
                                <ShieldCheck size={20} /> MARK AS FOUND
                            </>
                        ) : (
                            <>
                                <AlertTriangle size={20} /> REPORT MISSING
                            </>
                        )}
                    </button>
                    <button
                        onClick={fetchDogAndLocation}
                        style={{
                            padding: '1rem',
                            borderRadius: '1.5rem',
                            backgroundColor: '#fff',
                            color: '#64748b',
                            border: '1px solid #e2e8f0',
                            cursor: 'pointer',
                        }}
                    >
                        <RefreshCw size={20} className={loading ? 'spin' : ''} />
                    </button>
                </div>
            </header>

            <div className="card" style={{ height: '600px', padding: 0, overflow: 'hidden', position: 'relative' }}>
                {location ? (
                    <MapContainer
                        center={position}
                        zoom={15}
                        style={{ height: '100%', width: '100%' }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <Marker position={position}>
                            <Popup>
                                <div style={{ textAlign: 'center' }}>
                                    <strong>{dog?.name}</strong><br />
                                    Last seen: {new Date(location.timestamp).toLocaleTimeString()}
                                </div>
                            </Popup>
                        </Marker>
                    </MapContainer>
                ) : (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: '100%',
                        color: '#64748b'
                    }}>
                        <MapPin size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                        <p>No location data available for this device.</p>
                    </div>
                )}

                {dog?.is_lost && (
                    <div style={{
                        position: 'absolute',
                        top: '1rem',
                        right: '1rem',
                        zIndex: 1000,
                        backgroundColor: 'rgba(239, 68, 68, 0.95)',
                        color: 'white',
                        padding: '1rem 1.5rem',
                        borderRadius: '1rem',
                        backdropFilter: 'blur(8px)',
                        boxShadow: '0 10px 15px -3px rgba(239, 68, 68, 0.4)',
                        animation: 'pulse 2s infinite'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 800 }}>
                            <div style={{ width: '12px', height: '12px', backgroundColor: 'white', borderRadius: '50%', animation: 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
                            LIVE TRACKING ACTIVE
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes pulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.02); }
                }
                @keyframes ping {
                    75%, 100% { transform: scale(2); opacity: 0; }
                }
            `}</style>
        </div>
    );
};

export default LocationTracker;
