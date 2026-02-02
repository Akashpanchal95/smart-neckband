import React, { createContext, useContext, useState, type ReactNode } from 'react';
import apiClient from '../api/apiClient';

export interface DogData {
    id: number;
    name: string;
    breed: string;
    device_id: string | null;
    is_lost?: boolean;
}

interface DogContextType {
    dogs: DogData[];
    selectedDogId: number | null;
    setSelectedDogId: (id: number | null) => void;
    fetchDogs: () => Promise<void>;
}

const DogContext = createContext<DogContextType | undefined>(undefined);

export const DogProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [dogs, setDogs] = useState<DogData[]>([]);
    const [selectedDogId, setSelectedDogId] = useState<number | null>(null);

    const fetchDogs = async () => {
        try {
            const res = await apiClient.get('/dogs', { params: { page: 1, limit: 100 } });
            const list = res.data?.dogs ?? (Array.isArray(res.data) ? res.data : []);
            setDogs(list);
            if (list.length > 0 && selectedDogId === null) {
                setSelectedDogId(list[0].id);
            }
        } catch (err) {
            console.error('Error fetching dogs:', err);
        }
    };

    return (
        <DogContext.Provider value={{ dogs, selectedDogId, setSelectedDogId, fetchDogs }}>
            {children}
        </DogContext.Provider>
    );
};

export const useDogs = () => {
    const context = useContext(DogContext);
    if (!context) {
        throw new Error('useDogs must be used within a DogProvider');
    }
    return context;
};
