"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, deleteDoc, query, onSnapshot, where, serverTimestamp, getDocs, doc } from 'firebase/firestore';
import type { WishlistItem } from '@/lib/types';
import { useToast } from './use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface WishlistContextType {
  wishlist: WishlistItem[];
  addToWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
  loading: boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  useEffect(() => {
    let isMounted = true;
    let unsubscribe = () => {};

    if (user && firestore) {
      if (isMounted) setLoading(true);
      const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
      const q = query(wishlistRef);

      unsubscribe = onSnapshot(q, (querySnapshot) => {
        const items = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        } as WishlistItem));
        if (isMounted) {
          setWishlist(items);
          setLoading(false);
        }
      }, (error) => {
        console.error("Error fetching wishlist:", error);
        if (isMounted) setLoading(false);
      });

    } else {
      if (isMounted) {
        setWishlist([]);
        setLoading(false);
      }
    }

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [user?.uid, firestore]);

  const addToWishlist = useCallback(async (productId: string) => {
    if (!user || !firestore) {
      toast({
        variant: "destructive",
        title: "Please log in",
        description: "You need to be logged in to add items to your wishlist.",
      });
      return;
    }
    
    if(wishlist.some(item => item.productId === productId)) {
      toast({
        title: "Already in wishlist",
        description: "This item is already in your wishlist.",
      });
      return;
    }

    const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
    const data = {
      productId: productId,
      addedAt: serverTimestamp(),
    };
    addDoc(wishlistRef, data)
      .then(() => {
        toast({
          title: "Added to wishlist",
        });
      })
      .catch((error) => {
        console.error("Error adding to wishlist:", error);
        const permissionError = new FirestorePermissionError({
          path: wishlistRef.path,
          operation: 'create',
          requestResourceData: data
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  }, [user, firestore, toast, wishlist]);

  const removeFromWishlist = useCallback(async (productId: string) => {
    if (!user || !firestore) return;

    try {
      const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
      const q = query(wishlistRef, where("productId", "==", productId));
      const querySnapshot = await getDocs(q);

      const batch: Promise<void>[] = [];
      querySnapshot.forEach((doc) => {
        batch.push(deleteDoc(doc.ref));
      });
      await Promise.all(batch);

      toast({
        title: "Removed from wishlist",
      });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      const itemToDelete = wishlist.find(item => item.productId === productId);
      if (itemToDelete) {
         const permissionError = new FirestorePermissionError({
          path: doc(firestore, `users/${user.uid}/wishlist`, itemToDelete.id).path,
          operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
      }
    }
  }, [user, firestore, toast, wishlist]);

  const value = {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    loading,
  };

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
