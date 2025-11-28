'use client';

import { useEffect } from 'react';
import { errorEmitter } from '@/firebase/error-emitter';
import { useToast } from '@/hooks/use-toast';
import { FirestorePermissionError } from '@/firebase/errors';

export function FirebaseErrorListener() {
  const { toast } = useToast();

  useEffect(() => {
    const handleError = (error: FirestorePermissionError) => {
      console.error(error); // This will show the rich error in the browser console.
      
      // We can also show a toast to the user.
      toast({
        variant: "destructive",
        title: "Permission Denied",
        description: "You don't have permission to perform this action.",
      });

      // In a dev environment, you might want to throw the error to see the Next.js overlay
      if (process.env.NODE_ENV === 'development') {
        // This is a bit of a hack to make Next.js show the error overlay
        setTimeout(() => {
          throw error;
        }, 0)
      }
    };

    errorEmitter.on('permission-error', handleError);

    return () => {
      errorEmitter.off('permission-error', handleError);
    };
  }, [toast]);

  return null; // This component does not render anything
}
