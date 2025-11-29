
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProductCard } from '@/components/product-card';
import { getProducts } from '@/lib/data';
import { ArrowRight } from 'lucide-react';
import { placeHolderImages } from '@/lib/placeholder-images';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Product, Category } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';

export default function Home() {
  const firestore = useFirestore();
  const [productsCollection, loading, error] = useCollection(
    collection(firestore, 'products')
  );

  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));
  const categories = useMemo(() => categoriesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as Category })) || [], [categoriesCollection]);

  const products = productsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)) || getProducts();

  const featuredProducts = products.slice(0, 4);
  const heroImage = placeHolderImages.find(img => img.id === 'hero-1');

  return (
    <div className="flex flex-col gap-12 md:gap-20">
      {/* Hero Section */}
      <section className="relative h-[50vh] md:h-[70vh] w-full">
        {heroImage && (
          <Image
            src={heroImage.imageUrl}
            alt={heroImage.description}
            fill
            className="object-cover"
            priority
            data-ai-hint={heroImage.imageHint}
          />
        )}
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative h-full flex flex-col items-center justify-center text-center text-white p-4">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight">
            Nurturing Your Little Sprouts
          </h1>
          <p className="mt-4 max-w-2xl text-lg md:text-xl">
            Discover a world of carefully selected products for every stage, from newborn to maternity.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link href="/products">Shop All Products <ArrowRight className="ml-2" /></Link>
          </Button>
        </div>
      </section>

      {/* Categories Section */}
      <section className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl md:text-3xl font-bold">Shop by Category</h2>
          <Button variant="ghost" asChild>
            <Link href="/products">View All <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.slice(0, 6).map((category) => {
            // This is a placeholder since we removed the direct image link from the category type.
            // A more robust solution might involve adding image references back to the category documents.
            const categoryImage = placeHolderImages.find(p => p.id.startsWith('cat-')); 
            return (
              <Link href={`/products?category=${category.slug}`} key={category.id}>
                <Card className="overflow-hidden group hover:shadow-lg transition-shadow duration-300">
                  <CardContent className="p-0">
                    <div className="relative aspect-square">
                      {categoryImage && (
                        <Image
                          src={categoryImage.imageUrl}
                          alt={category.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                          data-ai-hint={categoryImage.imageHint}
                        />
                      )}
                    </div>
                    <div className="p-4 h-24 flex items-center justify-center">
                      <h3 className="font-semibold text-center">{category.name}</h3>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )
          })}
        </div>
      </section>
      
      {/* Featured Products Section */}
      <section className="container mx-auto px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-center mb-8">
          Our Featured Products
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading && Array.from({ length: 4 }).map((_, i) => (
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
          {!loading && featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
