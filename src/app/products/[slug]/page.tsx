
"use client";

import { useState, use } from 'react';
import Image from 'next/image';
import { reviews as allReviews, getProducts } from '@/lib/data';
import { notFound } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { StarsRating } from '@/components/stars-rating';
import { formatCurrency } from '@/lib/utils';
import { useCart } from '@/hooks/use-cart';
import { Check, Shield, Truck } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { placeHolderImages } from '@/lib/placeholder-images';
import { ProductCard } from '@/components/product-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { useDocument } from 'react-firebase-hooks/firestore';
import { doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { Product } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection } from 'firebase/firestore';

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);
  const firestore = useFirestore();

  // This is not efficient, but it's the only way to get a single document by a field other than ID with react-firebase-hooks.
  // For a real app, you should have a better way to query, or denormalize data.
  const [productsCollection, productsLoading] = useCollection(collection(firestore, 'products'));
  const productDoc = productsCollection?.docs.find(doc => doc.data().slug === slug);

  const product = productDoc ? { id: productDoc.id, ...productDoc.data() } as Product : undefined;

  const [activeImage, setActiveImage] = useState(product?.images[0]);

  const productReviews = allReviews.filter(r => r.productId === product?.id);

  const [recommendedProductsCollection, recommendedProductsLoading] = useCollection(collection(firestore, 'products'));
  const recommendedProducts = recommendedProductsCollection?.docs
    .map(doc => ({ id: doc.id, ...doc.data() } as Product))
    .filter(p => p.category === product?.category && p.id !== product?.id)
    .slice(0, 4) || [];

  if (productsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          <div>
            <Skeleton className="aspect-square w-full rounded-lg" />
            <div className="grid grid-cols-4 gap-2 mt-4">
              <Skeleton className="aspect-square rounded-md" />
              <Skeleton className="aspect-square rounded-md" />
              <Skeleton className="aspect-square rounded-md" />
              <Skeleton className="aspect-square rounded-md" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Separator />
            <Skeleton className="h-12 w-32" />
          </div>
        </div>
      </div>
    )
  }
  
  if (!product) {
    // Wait for loading to finish before showing not found
    if (!productsLoading) {
      notFound();
    }
    return null; // or a loading skeleton
  }

  // setActiveImage may be called before product is loaded
  if (product && !activeImage) {
    setActiveImage(product.images[0]);
  }
  
  const activeImageDetails = activeImage ? placeHolderImages.find(p => p.id === activeImage.id) : null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="flex flex-col gap-4">
          <Dialog>
            <DialogTrigger asChild>
              <div className="relative aspect-square w-full rounded-lg overflow-hidden cursor-zoom-in">
                {activeImageDetails && (
                  <Image
                    src={activeImageDetails.imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    data-ai-hint={activeImageDetails.imageHint}
                  />
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="max-w-3xl h-auto p-0">
               {activeImageDetails && <Image src={activeImageDetails.imageUrl} alt={product.name} width={1200} height={1200} className="object-contain rounded-lg" />}
            </DialogContent>
          </Dialog>
          <div className="grid grid-cols-4 gap-2">
            {product.images.map((img) => {
              const imageDetails = placeHolderImages.find(p => p.id === img.id);
              return imageDetails ? (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(img)}
                  className={`relative aspect-square rounded-md overflow-hidden ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring ${activeImage?.id === img.id ? 'ring-2 ring-primary' : ''}`}
                >
                  <Image
                    src={imageDetails.imageUrl}
                    alt={`${product.name} thumbnail`}
                    fill
                    className="object-cover"
                    data-ai-hint={imageDetails.imageHint}
                  />
                </button>
              ) : null;
            })}
          </div>
        </div>

        {/* Product Info */}
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <StarsRating rating={product.rating} />
            <span className="text-sm text-muted-foreground">{product.rating.toFixed(1)} ({product.reviewCount} reviews)</span>
          </div>
          <p className="text-3xl font-bold mt-4">{formatCurrency(product.price)}</p>
          <p className="text-muted-foreground mt-4">{product.description}</p>
          
          <Separator className="my-6" />

          <div className="flex items-center gap-4">
            <Button size="lg" onClick={() => addToCart(product, quantity)}>
              Add to Cart
            </Button>
          </div>
          
          <div className="mt-6 space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-500" />
              <span>In Stock ({product.stock} available)</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-muted-foreground" />
              <span>Ships within 2-3 business days</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-muted-foreground" />
              <span>2-year warranty included</span>
            </div>
          </div>
          
          <Accordion type="single" collapsible className="w-full mt-6">
            <AccordionItem value="features">
              <AccordionTrigger>Features</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  {product.features.map((feature, i) => <li key={i}>{feature}</li>)}
                </ul>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="reviews">
              <AccordionTrigger>Reviews ({productReviews.length})</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-6">
                  {productReviews.map(review => (
                    <div key={review.id} className="flex gap-4">
                      <Avatar>
                        <AvatarFallback>{review.author.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{review.author}</p>
                          <span className="text-xs text-muted-foreground">{review.date}</span>
                        </div>
                        <StarsRating rating={review.rating} iconSize={14} />
                        <h4 className="font-medium mt-1">{review.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">{review.comment}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>
      
      {/* Recommended Products */}
      <div className="mt-16 lg:mt-24">
        <h2 className="text-2xl font-bold text-center mb-8">You Might Also Like</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* This is where AI-powered recommendations would be displayed. */}
          {recommendedProducts.map(recProduct => (
            <ProductCard key={recProduct.id} product={recProduct} />
          ))}
        </div>
      </div>
    </div>
  );
}
