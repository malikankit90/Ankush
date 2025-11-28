
'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import type { Child } from '@/lib/types';

interface ShoppingForContextType {
    selectedChildId: string | null;
    setSelectedChildId: (id: string | null) => void;
    children: Child[];
    loading: boolean;
    getSelectedChild: () => Child | undefined;
}

const ShoppingForContext = createContext<ShoppingForContextType | undefined>(undefined);

export const ShoppingForProvider = ({ children }: { children: ReactNode }) => {
    const [selectedChildId, setSelectedChildId] = useState<string | null>(null);
    const [childProfiles, setChildProfiles] = useState<Child[]>([]);
    const [loading, setLoading] = useState(true);
    const { user } = useUser();
    const firestore = useFirestore();

    useEffect(() => {
        if (user && firestore) {
            setLoading(true);
            const childrenRef = collection(firestore, `users/${user.uid}/children`);
            const unsubscribe = onSnapshot(childrenRef, (snapshot) => {
                const childrenData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Child));
                setChildProfiles(childrenData);
                // If the selected child is no longer available, reset it
                if (selectedChildId && !childrenData.some(c => c.id === selectedChildId)) {
                    setSelectedChildId(null);
                }
                setLoading(false);
            }, () => setLoading(false));

            return () => unsubscribe();
        } else {
            setChildProfiles([]);
            setSelectedChildId(null);
            setLoading(false);
        }
    }, [user, firestore, selectedChildId]);

    const getSelectedChild = useCallback(() => {
        return childProfiles.find(child => child.id === selectedChildId);
    }, [childProfiles, selectedChildId]);

    const value = {
        selectedChildId,
        setSelectedChildId,
        children: childProfiles,
        loading,
        getSelectedChild
    };

    return <ShoppingForContext.Provider value={value}>{children}</ShoppingForContext.Provider>;
};

export const useShoppingFor = () => {
    const context = useContext(ShoppingForContext);
    if (context === undefined) {
        throw new Error('useShoppingFor must be used within a ShoppingForProvider');
    }
    return context;
};

    