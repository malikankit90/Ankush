'use client';

import { useEffect, useState } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useAuth, useFirestore } from '@/firebase/provider';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

export function useUser() {
  const auth = useAuth();
  const firestore = useFirestore();
  const [authUser, authLoading, authError] = useAuthState(auth);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) {
      setLoading(true);
      return;
    }

    if (!authUser) {
      setUser(null);
      setLoading(false);
      return;
    }

    const userRef = doc(firestore, `users/${authUser.uid}`);

    // Set up a real-time listener for the user's document
    const unsubscribe = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        setUser({
          uid: authUser.uid,
          ...docSnap.data()
        } as User);
      } else {
        // Create the document if it doesn't exist
        const userData: User = {
          uid: authUser.uid,
          email: authUser.email,
          displayName: authUser.displayName,
          photoURL: authUser.photoURL,
          role: 'customer', // Assign default role
        };
        setDoc(userRef, userData, { merge: true })
          .then(() => setUser(userData))
          .catch((serverError) => {
            const permissionError = new FirestorePermissionError({
              path: userRef.path,
              operation: 'create',
              requestResourceData: userData,
            } satisfies SecurityRuleContext);
            errorEmitter.emit('permission-error', permissionError);
          });
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching user document:", error);
      const permissionError = new FirestorePermissionError({
        path: userRef.path,
        operation: 'get',
      });
      errorEmitter.emit('permission-error', permissionError);
      setLoading(false);
    });

    // Cleanup the listener on unmount
    return () => unsubscribe();
  }, [authUser, firestore, authLoading]);

  return { user, loading, error: authError };
}
