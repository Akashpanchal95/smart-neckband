import React from 'react';
import StressMonitor from '../components/StressMonitor';
import ActivityTracker from '../components/ActivityTracker';
import SleepTracker from '../components/SleepTracker';
import EnhancedAnalytics from '../components/EnhancedAnalytics';
import { Brain, Smartphone } from 'lucide-react';
import type { DogData } from '../App';

interface AiHealthProps {
    dogs: DogData[];
    selectedDogId: number | null;
    onDogChange: (id: number) => void;
}

const AiHealth: React.FC<AiHealthProps> = ({ dogs, selectedDogId, onDogChange }) => {

    const selectedDog = dogs.find(d => d.id === selectedDogId);

    return (
        <div className="app-container">
            <div className="dashboard-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div className="icon-wrapper" style={{
                        backgroundColor: '#f3e8ff',
                        color: '#9333ea',
                        width: '64px',
                        height: '64px'
                    }}>
                        <Brain size={32} />
                    </div>
                    <div>
                        <h1 style={{ margin: 0, fontSize: '2.25rem', fontWeight: 800 }}>AI Health Monitoring</h1>
                        <p className="stat-label" style={{ fontSize: '1rem' }}>
                            {selectedDog ? `Analyzing health patterns for ${selectedDog.name}` : 'Real-time health analysis and predictive insights'}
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
                            <Smartphone size={48} className="text-muted" style={{ opacity: 0.5 }} />
                        </div>
                        <h3 style={{ fontSize: '1.5rem' }}>No Pet Selected</h3>
                        <p className="text-muted" style={{ maxWidth: '300px', margin: '0 auto' }}>
                            Please select a pet from the dropdown above to view AI health insights.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    <EnhancedAnalytics dogId={selectedDogId} />
                    <div className="space-y-8">
                        <StressMonitor dogId={selectedDogId} />
                        <ActivityTracker dogId={selectedDogId} />
                        <SleepTracker dogId={selectedDogId} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default AiHealth;
