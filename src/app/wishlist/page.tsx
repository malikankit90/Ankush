
"use client";

import { useWishlist } from "@/hooks/use-wishlist";
import { useUser, useFirestore } from "@/firebase";
import { ProductCard } from "@/components/product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { collection, doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { Heart } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function WishlistPage() {
  const { wishlist, loading: wishlistLoading } = useWishlist();
  const { user } = useUser();
  const firestore = useFirestore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      if (wishlist.length > 0 && firestore) {
        setLoading(true);
        // Ensure product IDs are unique to prevent key errors
        const uniqueProductIds = [...new Set(wishlist.map(item => item.productId))];
        
        const productPromises = uniqueProductIds.map(productId => {
          const productRef = doc(firestore, "products", productId);
          return getDoc(productRef);
        });
        const productDocs = await Promise.all(productPromises);
        const fetchedProducts = productDocs
          .filter(doc => doc.exists())
          .map(doc => ({ id: doc.id, ...doc.data() } as Product));
        setProducts(fetchedProducts);
        setLoading(false);
      } else {
        setProducts([]);
        setLoading(false);
      }
    };

    if (!wishlistLoading) {
        fetchProducts();
    }
  }, [wishlist, firestore, wishlistLoading]);
  
  if (!user && !wishlistLoading) {
    return (
       <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Please log in</h1>
        <p className="text-muted-foreground mt-2">You need to be logged in to see your wishlist.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Log In</Link>
        </Button>
      </div>
    );
  }

  const isLoading = wishlistLoading || loading;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">My Wishlist</h1>
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="aspect-[4/3] w-full" />
              <CardContent className="p-4 space-y-2">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex items-center justify-between pt-2">
                  <Skeleton className="h-6 w-1/4" />
                  <Skeleton className="h-10 w-10 rounded-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {!isLoading && products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      ) : !isLoading && (
         <div className="text-center py-20 border-2 border-dashed rounded-lg">
          <Heart className="mx-auto h-16 w-16 text-muted-foreground" />
          <h2 className="mt-6 text-xl font-semibold">Your wishlist is empty</h2>
          <p className="mt-2 text-muted-foreground">Looks like you haven't added anything yet.</p>
          <Button asChild className="mt-6">
            <Link href="/products">Find Products You'll Love</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
