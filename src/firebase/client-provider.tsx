
'use client';

import {FirebaseProvider} from '@/firebase/provider';
import {initializeFirebase} from '@/firebase/index';
import type {ReactNode} from 'react';
import {useEffect, useState} from 'react';

/**
 * Ensures that Firebase is initialized only on the client side.
 */
export function FirebaseClientProvider({children}: {children: ReactNode}) {
  const [firebaseInstances, setFirebaseInstances] = useState<any>(null);

  useEffect(() => {
    const instances = initializeFirebase();
    setFirebaseInstances(instances);
  }, []);

  if (!firebaseInstances) {
    return null; // Or a loading spinner
  }

  return (
    <FirebaseProvider
      firebaseApp={firebaseInstances.app}
      auth={firebaseInstances.auth}
      firestore={firebaseInstances.firestore}
      storage={firebaseInstances.storage}
    >
      {children}
    </FirebaseProvider>
  );
}
