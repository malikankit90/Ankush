"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, deleteDoc, query, onSnapshot, where, serverTimestamp, getDocs } from 'firebase/firestore';
import type { WishlistItem } from '@/lib/types';
import { useToast } from './use-toast';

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
    if (user && firestore) {
      setLoading(true);
      const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
      const q = query(wishlistRef);

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const items = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
        } as WishlistItem));
        setWishlist(items);
        setLoading(false);
      }, (error) => {
        console.error("Error fetching wishlist:", error);
        setLoading(false);
      });

      return () => unsubscribe();
    } else {
      setWishlist([]);
      setLoading(false);
    }
  }, [user, firestore]);

  const addToWishlist = useCallback(async (productId: string) => {
    if (!user || !firestore) {
      toast({
        variant: "destructive",
        title: "Please log in",
        description: "You need to be logged in to add items to your wishlist.",
      });
      return;
    }
    
    // Prevent adding duplicates
    if(wishlist.some(item => item.productId === productId)) {
      toast({
        title: "Already in wishlist",
        description: "This item is already in your wishlist.",
      });
      return;
    }

    try {
      const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
      await addDoc(wishlistRef, {
        productId: productId,
        addedAt: serverTimestamp(),
      });
      toast({
        title: "Added to wishlist",
      });
    } catch (error) {
      console.error("Error adding to wishlist:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not add item to wishlist.",
      });
    }
  }, [user, firestore, toast, wishlist]);

  const removeFromWishlist = useCallback(async (productId: string) => {
    if (!user || !firestore) return;

    try {
      const wishlistRef = collection(firestore, `users/${user.uid}/wishlist`);
      const q = query(wishlistRef, where("productId", "==", productId));
      const querySnapshot = await getDocs(q);

      querySnapshot.forEach((doc) => {
        deleteDoc(doc.ref);
      });

      toast({
        title: "Removed from wishlist",
      });
    } catch (error) {
      console.error("Error removing from wishlist:", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Could not remove item from wishlist.",
      });
    }
  }, [user, firestore, toast]);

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
