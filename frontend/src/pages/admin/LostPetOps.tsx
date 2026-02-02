import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import { MapContainer, TileLayer, Polyline, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Clock, ShieldAlert, Navigation, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

interface LostPet {
    id: number;
    name: string;
    breed: string;
    last_lat: number | null;
    last_lng: number | null;
    lost_since: string;
    device_id: string | null;
}

const LostPetOps: React.FC = () => {
    const [cases, setCases] = useState<LostPet[]>([]);
    const [selectedCase, setSelectedCase] = useState<LostPet | null>(null);
    const [route, setRoute] = useState<[number, number][]>([]);
    const [loading, setLoading] = useState(true);
    const [routeLoading, setRouteLoading] = useState(false);

    const fetchCases = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/lost-pets`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = Array.isArray(res.data) ? res.data : [];
            setCases(data);
            if (data.length > 0) {
                setSelectedCase(prev => prev && data.some((c: LostPet) => c.id === prev.id) ? prev : data[0]);
            } else {
                setSelectedCase(null);
                setRoute([]);
            }
        } catch (err) {
            toast.error('Failed to load active cases');
            setCases([]);
            setSelectedCase(null);
            setRoute([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchRoute = async (caseId: number) => {
        try {
            setRouteLoading(true);
            setRoute([]);
            const token = localStorage.getItem('token');
            const res = await axios.get(`${API_BASE_URL}/api/admin/lost-pets/${caseId}/route`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (Array.isArray(res.data)) {
                const path: [number, number][] = res.data
                    .map((p: { latitude?: number; longitude?: number }): [number, number] => [Number(p.latitude), Number(p.longitude)])
                    .filter(([lat, lng]) => Number.isFinite(lat) && Number.isFinite(lng));
                setRoute(path);
            } else {
                setRoute([]);
            }
        } catch (err) {
            toast.error('Failed to load route');
            setRoute([]);
        } finally {
            setRouteLoading(false);
        }
    };

    useEffect(() => {
        fetchCases();
    }, []);

    useEffect(() => {
        if (selectedCase) fetchRoute(selectedCase.id);
    }, [selectedCase?.id]);

    if (loading) return <div>Initializing mission control...</div>;

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', margin: 0 }}>Lost-Pet Operations</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <button
                        onClick={() => fetchCases()}
                        disabled={loading}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', borderRadius: '0.75rem',
                            border: '1px solid #e2e8f0', backgroundColor: 'white', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 600
                        }}
                    >
                        <RefreshCw size={18} style={{ opacity: loading ? 0.5 : 1 }} /> Refresh
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fee2e2', color: '#b91c1c', padding: '0.5rem 1rem', borderRadius: '1rem', fontWeight: 700 }}>
                        <ShieldAlert size={18} /> {cases.length} ACTIVE CASES
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '2rem' }}>
                {/* Case List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {cases.map(pet => (
                        <div
                            key={pet.id}
                            onClick={() => setSelectedCase(pet)}
                            style={{
                                padding: '1.25rem',
                                backgroundColor: selectedCase?.id === pet.id ? '#1e293b' : 'white',
                                color: selectedCase?.id === pet.id ? 'white' : '#1e293b',
                                borderRadius: '1rem',
                                cursor: 'pointer',
                                border: '1px solid #e2e8f0',
                                transition: 'all 0.2s'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{pet.name}</span>
                                <span style={{ fontSize: '0.8rem', opacity: 0.7 }}>{pet.breed}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                                <Clock size={14} /> Reported {new Date(pet.lost_since).toLocaleDateString()}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                                <MapPin size={14} />
                                {pet.last_lat !== null && pet.last_lng !== null
                                    ? `Last seen near ${pet.last_lat.toFixed(4)}, ${pet.last_lng.toFixed(4)}`
                                    : 'No location data available'
                                }
                            </div>
                        </div>
                    ))}
                    {!cases.length && <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No active lost pet reports.</div>}
                </div>

                {/* Tracking View */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {selectedCase ? (
                        <>
                            {typeof selectedCase.last_lat === 'number' && typeof selectedCase.last_lng === 'number' && !Number.isNaN(selectedCase.last_lat) && !Number.isNaN(selectedCase.last_lng) ? (
                                <div style={{ position: 'relative', height: '500px', borderRadius: '1rem', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                    <MapContainer key={`map-${selectedCase.id}`} center={[selectedCase.last_lat, selectedCase.last_lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
                                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                        {route.length > 0 && <Polyline positions={route} color="#ef4444" weight={4} dashArray="5, 10" />}
                                        <Marker position={[selectedCase.last_lat, selectedCase.last_lng]}>
                                            <Popup>Last Known Location of {selectedCase.name}</Popup>
                                        </Marker>
                                    </MapContainer>
                                    {routeLoading && <div style={{ position: 'absolute', top: '1rem', left: '1rem', zIndex: 1000, backgroundColor: 'rgba(255,255,255,0.9)', padding: '0.5rem 1rem', borderRadius: '0.5rem', fontSize: '0.85rem' }}>Loading route...</div>}
                                </div>
                            ) : (
                                <div style={{ height: '500px', borderRadius: '1rem', overflow: 'hidden', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', color: '#64748b' }}>
                                    <div style={{ textAlign: 'center' }}>
                                        <MapPin size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                                        <div style={{ fontSize: '1.1rem', fontWeight: 600 }}>No location data available</div>
                                        <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Device may be offline or no telemetry data recorded</div>
                                    </div>
                                </div>
                            )}

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                                <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '1rem' }}>
                                    <div style={{ color: '#64748b', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Route Confidence</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#16a34a' }}>High</div>
                                </div>
                                <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '1rem' }}>
                                    <div style={{ color: '#64748b', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Search Radius</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1e293b' }}>500m</div>
                                </div>
                                <div style={{ backgroundColor: '#f8fafc', padding: '1.5rem', borderRadius: '1rem' }}>
                                    <div style={{ color: '#64748b', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '0.5rem' }}>Battery Remaining</div>
                                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f59e0b' }}>34%</div>
                                </div>
                            </div>

                            <button style={{
                                padding: '1rem',
                                backgroundColor: '#1e293b',
                                color: 'white',
                                border: 'none',
                                borderRadius: '1rem',
                                fontWeight: 700,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.75rem',
                                cursor: 'pointer'
                            }}>
                                <Navigation size={20} /> Deploy Recovery Notification to Nearby Users
                            </button>
                        </>
                    ) : (
                        <div style={{ height: '100%', minHeight: '400px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9', borderRadius: '1rem', color: '#64748b', padding: '2rem', textAlign: 'center' }}>
                            {cases.length === 0
                                ? 'No active lost-pet reports. Mark a dog as lost from the owner Location Tracker to see cases here.'
                                : 'Select a case from the list to view tracking and route.'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default LostPetOps;
