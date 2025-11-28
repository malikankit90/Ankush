
import 'server-only';
import { cookies } from 'next/headers';
import { initializeFirebase } from '@/firebase/server';

/**
 * Retrieves the authenticated user on the server side using the session cookie.
 * @returns The decoded user token or null if not authenticated.
 */
export async function getAuthenticatedUser() {
  const { auth } = initializeFirebase();
  const sessionCookie = cookies().get('session')?.value;

  if (!sessionCookie) {
    return null;
  }

  try {
    const decodedIdToken = await auth.verifySessionCookie(sessionCookie, true);
    return decodedIdToken;
  } catch (error) {
    console.error('Failed to verify session cookie:', error);
    return null;
  }
}
