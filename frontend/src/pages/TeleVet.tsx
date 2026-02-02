import React, { useState } from 'react';
import VetDiscovery from '../components/VetDiscovery';
import ConsultationSuite from '../components/ConsultationSuite';
import { Stethoscope } from 'lucide-react';
import type { DogData } from '../App';

interface TeleVetProps {
    dogs: DogData[];
    selectedDogId: number | null;
    onDogChange: (id: number) => void;
}

const TeleVet: React.FC<TeleVetProps> = ({ dogs, selectedDogId, onDogChange }) => {
    const [activeConsultation, setActiveConsultation] = useState<{ vet: any, type: 'chat' | 'audio' | 'video' } | null>(null);

    const selectedDog = dogs.find(d => d.id === selectedDogId);

    return (
        <div className="app-container">
            <div className="dashboard-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="icon-wrapper" style={{
                        backgroundColor: '#dbeafe',
                        color: '#2563eb',
                        width: '64px',
                        height: '64px'
                    }}>
                        <Stethoscope size={32} />
                    </div>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '2.25rem', fontWeight: 800 }}>Tele-Vet Consultations</h1>
                        <p className="stat-label" style={{ fontSize: '1rem' }}>
                            {selectedDog ? `Consultations for ${selectedDog.name}` : 'Connect with verified veterinarians instantly'}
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
                            <Stethoscope size={48} className="text-muted" />
                        </div>
                        <h3 style={{ fontSize: '1.5rem' }}>No Pet Selected</h3>
                        <p className="text-muted" style={{ maxWidth: '300px', margin: '0 auto' }}>
                            Please select a pet from the dropdown above to find a veterinarian.
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    <VetDiscovery onSelect={(vet, type) => setActiveConsultation({ vet, type })} />

                    {activeConsultation && (
                        <ConsultationSuite
                            vet={activeConsultation.vet}
                            type={activeConsultation.type}
                            dogId={selectedDogId}
                            onClose={() => setActiveConsultation(null)}
                        />
                    )}
                </>
            )}
        </div>
    );
};

export default TeleVet;
