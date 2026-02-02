import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../config';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { Map as MapIcon, BarChart2, Activity, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

interface DeviceLocation {
    device_id: string;
    dog_name: string;
    breed?: string;
    lat: number;
    lng: number;
    last_seen: string;
    location_pending?: boolean;
}

// Highlighted dog marker: visible circle with paw icon
// Fit map bounds to show all markers when locations change
function FitBoundsToMarkers({ locations }: { locations: DeviceLocation[] }) {
    const map = useMap();
    const validLocations = locations.filter(
        (loc) => loc != null && loc.lat != null && loc.lng != null && !Number.isNaN(Number(loc.lat)) && !Number.isNaN(Number(loc.lng))
    );
    const coordKey = validLocations.map((l) => `${l.lat},${l.lng}`).join(';');
    React.useEffect(() => {
        if (validLocations.length === 0) return;
        if (validLocations.length === 1) {
            map.setView([Number(validLocations[0].lat), Number(validLocations[0].lng)], 14);
            return;
        }
        const bounds = L.latLngBounds(
            validLocations.map((loc) => [Number(loc.lat), Number(loc.lng)] as [number, number])
        );
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }, [map, coordKey]);
    return null;
}

const dogIcon = L.divIcon({
    html: `
      <div style="
        width: 42px; height: 42px;
        background: #6366f1;
        border: 3px solid #fff;
        border-radius: 50%;
        box-shadow: 0 2px 10px rgba(0,0,0,0.45);
        display: flex; align-items: center; justify-content: center;
      ">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="12" cy="16" rx="4" ry="5"/>
          <circle cx="9" cy="10" r="2.5"/>
          <circle cx="15" cy="10" r="2.5"/>
          <circle cx="12" cy="7" r="2"/>
          <circle cx="6" cy="12" r="2"/>
          <circle cx="18" cy="12" r="2"/>
        </svg>
      </div>
    `,
    className: 'dog-marker-icon',
    iconSize: [42, 42],
    iconAnchor: [21, 42],
});

interface BreedBenchmark {
    breed_name: string;
    avg_hr: number;
    avg_activity: number;
}

const RealTimeAnalytics: React.FC = () => {
    const [locations, setLocations] = useState<DeviceLocation[]>([]);
    const [benchmarks, setBenchmarks] = useState<BreedBenchmark[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        try {
            const token = localStorage.getItem('token');
            const [locRes, benchRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/admin/analytics/locations`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }),
                axios.get(`${API_BASE_URL}/api/admin/analytics/breed-benchmarks`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
            ]);
            const raw = Array.isArray(locRes.data) ? locRes.data : [];
            const normalized = raw.map((loc: any) => ({
                ...loc,
                lat: Number(loc?.lat ?? loc?.latitude ?? NaN),
                lng: Number(loc?.lng ?? loc?.longitude ?? NaN),
            })).filter((loc: any) => !Number.isNaN(loc.lat) && !Number.isNaN(loc.lng));
            setLocations(normalized);
            setBenchmarks(Array.isArray(benchRes.data) ? benchRes.data : []);
        } catch (err) {
            toast.error('Data sync failed');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 30000); // 30s refresh
        return () => clearInterval(interval);
    }, []);

    if (loading) return <div>Syncing real-time streams...</div>;

    return (
        <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#1e293b', marginBottom: '2rem' }}>Real-Time Analytics</h1>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
                {/* Geo Heatmap (Marker distribution) */}
                <div style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                        <MapIcon size={24} color="#6366f1" />
                        <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Global Device Distribution (hover for device ID)</h2>
                    </div>
                    {locations.length > 0 ? (
                        <div style={{ marginBottom: '1rem', fontSize: '0.85rem', color: '#64748b', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <span style={{ fontWeight: 600 }}>Devices on map:</span>
                            {locations.map(loc => (
                                <span key={loc.device_id} style={{ marginRight: '0.75rem' }}><strong>{loc.device_id}</strong> ({loc.dog_name || '—'})</span>
                            ))}
                        </div>
                    ) : (
                        <p style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#64748b' }}>No device locations in database yet. Data will appear once devices send telemetry.</p>
                    )}
                    <div style={{ height: '450px', borderRadius: '1rem', overflow: 'hidden', border: '1px solid #f1f5f9' }}>
                        <MapContainer center={[28.6139, 77.2090]} zoom={10} style={{ height: '100%', width: '100%' }}>
                            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                            <FitBoundsToMarkers locations={locations} />
                            {locations.map((loc) => (
                                <Marker key={loc.device_id} position={[loc.lat, loc.lng]} icon={dogIcon}>
                                    <Tooltip direction="top" permanent={false} opacity={0.95}>
                                        <strong>Device: {loc.device_id}</strong><br />
                                        {loc.dog_name || '—'} {loc.breed ? `(${loc.breed})` : ''}
                                    </Tooltip>
                                    <Popup>
                                        <strong>Device ID: {loc.device_id}</strong><br />
                                        Dog: {loc.dog_name || '—'}<br />
                                        Breed: {loc.breed || '—'}<br />
                                        {loc.location_pending ? (
                                            <span style={{ color: '#f59e0b' }}>Location pending (no telemetry yet)</span>
                                        ) : (
                                            <>Last Seen: {loc.last_seen ? new Date(loc.last_seen).toLocaleString() : '—'}</>
                                        )}
                                    </Popup>
                                </Marker>
                            ))}
                        </MapContainer>
                    </div>
                </div>

                {/* Fleet Overview */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div style={{ backgroundColor: '#1e293b', padding: '1.5rem', borderRadius: '1rem', color: 'white' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                            <Activity size={20} color="#818cf8" />
                            <span style={{ fontWeight: 600 }}>Active Stream</span>
                        </div>
                        <p style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0.5rem 0' }}>{locations.length}</p>
                        <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.85rem' }}>Devices currently transmitting</p>
                    </div>

                    <div style={{ backgroundColor: '#6366f1', padding: '1.5rem', borderRadius: '1rem', color: 'white' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                            <Zap size={20} color="#c7d2fe" />
                            <span style={{ fontWeight: 600 }}>Data Rate</span>
                        </div>
                        <p style={{ fontSize: '2.5rem', fontWeight: 800, margin: '0.5rem 0' }}>1.2k</p>
                        <p style={{ margin: 0, color: '#e0e7ff', fontSize: '0.85rem' }}>Events per second</p>
                    </div>
                </div>
            </div>

            {/* Breed Benchmarks */}
            <div style={{ marginTop: '2rem', backgroundColor: 'white', padding: '2rem', borderRadius: '1rem', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
                    <BarChart2 size={24} color="#6366f1" />
                    <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Breed-Specific Benchmarking (Avg Activity)</h2>
                </div>
                <div style={{ height: '300px', width: '100%' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={benchmarks}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="breed_name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                            <RechartsTooltip
                                cursor={{ fill: '#f8fafc' }}
                                contentStyle={{ borderRadius: '0.75rem', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                            />
                            <Bar dataKey="avg_activity" radius={[4, 4, 0, 0]}>
                                {benchmarks.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#6366f1' : '#818cf8'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default RealTimeAnalytics;
