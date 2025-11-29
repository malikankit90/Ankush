
"use client";

import React, { createContext, useContext, useState, useMemo, ReactNode, useEffect } from 'react';
import type { CartItem, Product, ProductVariant } from '@/lib/types';
import { useToast } from "@/hooks/use-toast";

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: Product, quantity: number, variant: ProductVariant) => void;
  removeFromCart: (cartItemId: string, sku: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotal: number;
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

// Helper function to safely get cart from localStorage
const getInitialCart = () => {
    if (typeof window !== 'undefined') {
        try {
            const storedCart = localStorage.getItem('cartItems');
            return storedCart ? JSON.parse(storedCart) : [];
        } catch (error) {
            console.error("Failed to parse cart items from localStorage", error);
            return [];
        }
    }
    return [];
};


export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>(getInitialCart);
  const { toast } = useToast();

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('cartItems', JSON.stringify(cartItems));
    } catch (error) {
       console.error("Failed to save cart items to localStorage", error);
    }
  }, [cartItems]);


  const addToCart = (product: Product, quantity: number = 1, variant: ProductVariant) => {
    const cartItemId = `${product.id}-${variant.sku}`;
    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === cartItemId);
      if (existingItem) {
        return prevItems.map(item =>
          item.id === cartItemId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      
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
      return [...prevItems, newItem];
    });
    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const removeFromCart = (productId: string, sku: string) => {
    const cartItemId = `${productId}-${sku}`;
    setCartItems(prevItems => prevItems.filter(item => item.id !== cartItemId));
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
      setCartItems(prevItems =>
        prevItems.map(item =>
          item.id === cartItemId ? { ...item, quantity } : item
        )
      );
    }
  };

  const clearCart = () => {
    setCartItems([]);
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
