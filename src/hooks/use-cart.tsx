
"use client";

import React, { createContext, useContext, useState, useMemo, ReactNode, useEffect, useCallback } from 'react';
import type { CartItem, Product, ProductVariant } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, writeBatch, getDocs, query } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity: number, variant: ProductVariant) => void;
  removeFromCart: (productId: string, sku: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  itemCount: number;
  loading: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const LOCAL_STORAGE_CART_KEY = 'anonymousCart';

const getInitialLocalCart = (): CartItem[] => {
    if (typeof window !== 'undefined') {
        try {
            const storedCart = localStorage.getItem(LOCAL_STORAGE_CART_KEY);
            return storedCart ? JSON.parse(storedCart) : [];
        } catch (error) {
            console.error("Failed to parse local cart", error);
            return [];
        }
    }
    return [];
};


export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useUser();
  const firestore = useFirestore();
  const [cartItems, setCartItems] = useState<CartItem[]>(getInitialLocalCart());
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const mergeAndClearLocalCart = useCallback(async (uid: string) => {
    if (!firestore) return;
    const localCart = getInitialLocalCart();
    if (localCart.length === 0) return;

    const cartRef = collection(firestore, `users/${uid}/cart`);
    const batch = writeBatch(firestore);
    
    localCart.forEach(item => {
      const docRef = doc(cartRef, item.id);
      batch.set(docRef, item);
    });

    try {
      await batch.commit();
      localStorage.removeItem(LOCAL_STORAGE_CART_KEY);
    } catch (e) {
      console.error("Failed to merge local cart to firestore", e);
       errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: cartRef.path,
        operation: 'create',
        requestResourceData: localCart
      }));
    }
  }, [firestore]);


  useEffect(() => {
    let unsubscribe = () => {};

    if (user && firestore) {
      setLoading(true);
      
      mergeAndClearLocalCart(user.uid).then(() => {
        const cartRef = collection(firestore, `users/${user.uid}/cart`);
        unsubscribe = onSnapshot(cartRef, (snapshot) => {
            const items = snapshot.docs.map(doc => doc.data() as CartItem);
            setCartItems(items);
            setLoading(false);
        }, (error) => {
            console.error("Error syncing cart from Firestore:", error);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: cartRef.path,
                operation: 'list',
            }));
            setLoading(false);
        });
      });
    } else {
      setCartItems(getInitialLocalCart());
      setLoading(false);
    }

    return () => unsubscribe();
  }, [user, firestore, mergeAndClearLocalCart]);
  
  useEffect(() => {
    if (!user) {
       try {
         localStorage.setItem(LOCAL_STORAGE_CART_KEY, JSON.stringify(cartItems));
       } catch (error) {
          console.error("Failed to save cart items to localStorage", error);
       }
    }
  }, [cartItems, user]);


  const addToCart = (product: Product, quantity: number = 1, variant: ProductVariant) => {
    if (!user && !firestore) {
        // Handle anonymous user
        const cartItemId = `${product.id}-${variant.sku}`;
        const newItem: CartItem = {
            id: cartItemId,
            productId: product.id,
            name: product.name,
            quantity,
            price: variant.price,
            image: product.images?.[0],
            sku: variant.sku,
            color: variant.color,
            ageGroup: variant.ageGroup,
        };
        setCartItems(prevItems => {
            const existingItem = prevItems.find(item => item.id === cartItemId);
            if (existingItem) {
                return prevItems.map(item =>
                    item.id === cartItemId
                        ? { ...item, quantity: item.quantity + quantity }
                        : item
                );
            }
            return [...prevItems, newItem];
        });
    } else if (user && firestore) {
        const cartItemId = `${product.id}-${variant.sku}`;
        const itemRef = doc(firestore, `users/${user.uid}/cart`, cartItemId);
        const existingItem = cartItems.find(item => item.id === cartItemId);
        const dataToSet = {
            id: cartItemId,
            productId: product.id,
            name: product.name,
            quantity: (existingItem?.quantity || 0) + quantity,
            price: variant.price,
            image: product.images?.[0],
            sku: variant.sku,
            color: variant.color,
            ageGroup: variant.ageGroup,
        };

        setDoc(itemRef, dataToSet, { merge: true }).catch(error => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: itemRef.path,
                operation: existingItem ? 'update' : 'create',
                requestResourceData: dataToSet
            }));
        });
    }

    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const removeFromCart = (productId: string, sku: string) => {
    const cartItemId = `${productId}-${sku}`;

    if (user && firestore) {
      const itemRef = doc(firestore, `users/${user.uid}/cart`, cartItemId);
      deleteDoc(itemRef).catch(error => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: itemRef.path,
            operation: 'delete',
        }));
      });
    } else {
       setCartItems(prevItems => prevItems.filter(item => item.id !== cartItemId));
    }
    
    toast({
      title: "Item removed",
      description: `Item has been removed from your cart.`,
    });
  };

  const updateQuantity = (cartItemId: string, quantity: number) => {
    const item = cartItems.find(i => i.id === cartItemId);
    if (!item) return;

    if (quantity <= 0) {
      removeFromCart(item.productId, item.sku);
    } else {
       if (user && firestore) {
          const itemRef = doc(firestore, `users/${user.uid}/cart`, cartItemId);
          const dataToSet = { quantity };
          setDoc(itemRef, dataToSet, { merge: true }).catch(error => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: itemRef.path,
                operation: 'update',
                requestResourceData: dataToSet
            }));
          });
       } else {
          setCartItems(prevItems =>
            prevItems.map(item =>
              item.id === cartItemId ? { ...item, quantity } : item
            )
          );
       }
    }
  };

  const clearCart = () => {
    if (user && firestore) {
        const cartRef = collection(firestore, `users/${user.uid}/cart`);
        getDocs(cartRef).then(querySnapshot => {
            const batch = writeBatch(firestore);
            querySnapshot.forEach(doc => {
                batch.delete(doc.ref);
            });
            return batch.commit();
        }).catch(error => {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: cartRef.path,
                operation: 'list', 
            }));
        });
    } else {
        setCartItems([]);
    }
  };

  const cartTotal = useMemo(() => {
     return cartItems.reduce((total, item) => total + item.price * item.quantity, 0);
  }, [cartItems]);

  const itemCount = useMemo(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    cartTotal,
    itemCount,
    loading,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
