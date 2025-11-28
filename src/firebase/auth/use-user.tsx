'use client';

import { useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { useAuth, useFirestore } from '@/firebase/provider';
import { doc, setDoc } from 'firebase/firestore';
import type { User } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError, type SecurityRuleContext } from '@/firebase/errors';

export function useUser() {
  const auth = useAuth();
  const firestore = useFirestore();
  const [user, loading, error] = useAuthState(auth);

  useEffect(() => {
    if (user && firestore) {
      const userRef = doc(firestore, `users/${user.uid}`);
      const userData: Partial<User> = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      };

      setDoc(userRef, userData, { merge: true })
        .catch((serverError) => {
           const permissionError = new FirestorePermissionError({
            path: userRef.path,
            operation: 'update', // or 'create'
            requestResourceData: userData,
          } satisfies SecurityRuleContext);
          errorEmitter.emit('permission-error', permissionError);
        });
    }
  }, [user, firestore]);
  
  const typedUser = user ? {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  } as User : null;

  return { user: typedUser, loading, error };
}
