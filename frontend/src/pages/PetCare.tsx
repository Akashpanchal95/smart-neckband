import React, { useEffect, useState } from 'react';
import VoiceMessage from '../components/VoiceMessage';
import MedicalReminders from '../components/MedicalReminders';
import { getUserId } from '../utils/auth';
import { Dog, MessageSquare } from 'lucide-react';
import type { DogData } from '../App';

interface PetCareProps {
    dogs: DogData[];
    selectedDogId: number | null;
    onDogChange: (id: number) => void;
}

const PetCare: React.FC<PetCareProps> = ({ dogs, selectedDogId, onDogChange }) => {
    const [userId, setUserId] = useState<number | null>(null);

    useEffect(() => {
        setUserId(getUserId());
    }, []);

    const selectedDog = dogs.find(d => d.id === selectedDogId);

    if (!userId) {
        return <div className="app-container">Loading user profile...</div>;
    }

    return (
        <div className="app-container">
            <div className="dashboard-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="icon-wrapper" style={{
                        backgroundColor: '#e0e7ff',
                        color: '#6366f1',
                        width: '64px',
                        height: '64px'
                    }}>
                        <MessageSquare size={32} />
                    </div>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '2.25rem', fontWeight: 800 }}>Pet Care & Communication</h1>
                        <p className="stat-label" style={{ fontSize: '1rem' }}>
                            {selectedDog ? `Managing care for ${selectedDog.name}` : 'Select a pet to manage reminders and messages'}
                        </p>
                    </div>
                </div>

                <div className="selector-group">
                    <label className="stat-label" style={{ fontWeight: 600 }}>Switch Pet</label>
                    <select
                        className="device-selector"
                        style={{ padding: '0.75rem 1.25rem', fontSize: '1rem' }}
                        value={selectedDogId || ''}
                        onChange={(e) => onDogChange(Number(e.target.value))}
                    >
                        {!selectedDogId && <option value="" disabled>Select a Dog</option>}
                        {dogs.map(dog => (
                            <option key={dog.id} value={dog.id}>
                                {dog.name} ({dog.breed})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {!selectedDogId ? (
                <div className="card" style={{ justifyContent: 'center', padding: '6rem', marginTop: '2rem', borderStyle: 'dashed', borderWidth: '2px' }}>
                    <div style={{ textAlign: 'center' }}>
                        <div className="icon-wrapper" style={{ margin: '0 auto 1.5rem', backgroundColor: '#f1f5f9' }}>
                            <Dog size={48} className="text-muted" />
                        </div>
                        <h3 style={{ fontSize: '1.5rem' }}>No Pet Selected</h3>
                        <p className="text-muted" style={{ maxWidth: '300px', margin: '0 auto' }}>
                            Please select a pet from the dropdown above to access care features.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="space-y-6">
                        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
                            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                                Health & Reminders
                            </h2>
                            <MedicalReminders dogId={selectedDogId} userId={userId} />
                        </div>
                    </div>

                    <div className="space-y-6">
                        <VoiceMessage dogId={selectedDogId} userId={userId} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PetCare;
