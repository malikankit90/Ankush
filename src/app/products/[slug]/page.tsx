

"use client";

import { useState, useEffect, useMemo } from 'react';
import Image from 'next/image';
import { reviews as allReviews } from '@/lib/data';
import { notFound, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { StarsRating } from '@/components/stars-rating';
import { formatCurrency } from '@/lib/utils';
import { useCart } from '@/hooks/use-cart';
import { Check, Shield, Truck, XCircle } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ProductCard } from '@/components/product-card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, where } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { Product, Image as ProductImage, ProductVariant } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel"
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';


function getPriceRange(variants: Product['variants']) {
  if (!variants || variants.length === 0) return formatCurrency(0);
  const prices = variants.map(v => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return formatCurrency(min);
  return `${formatCurrency(min)} - ${formatCurrency(max)}`;
}

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const { addToCart } = useCart();
  const firestore = useFirestore();

  const [productsCollection, productsLoading] = useCollection(
    query(collection(firestore, 'products'), where('slug', '==', slug))
  );

  const productDoc = productsCollection?.docs[0];
  const productData = productDoc ? { id: productDoc.id, ...productDoc.data() } as Product : undefined;

  const [activeImage, setActiveImage] = useState<ProductImage | undefined>(undefined);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [selectedAgeGroup, setSelectedAgeGroup] = useState<string | undefined>(undefined);

  const uniqueColors = useMemo(() => {
    if (!productData) return [];
    return Array.from(new Set(productData.variants.map(v => v.color).filter(Boolean)));
  }, [productData]);

  const availableAgeGroupsForColor = useMemo(() => {
    if (!productData) return [];
    if (uniqueColors.length > 0 && !selectedColor) return [];

    const ageGroups = productData.variants
      .filter(v => v.color === selectedColor && v.ageGroup)
      .map(v => v.ageGroup!);
    return Array.from(new Set(ageGroups));
  }, [productData, selectedColor, uniqueColors.length]);
  
  const selectedVariant = useMemo(() => {
    if (!productData) return undefined;
    
    // If no options need to be selected, find the first available variant.
    if (uniqueColors.length === 0 && availableAgeGroupsForColor.length === 0) {
      return productData.variants[0];
    }
    
    return productData.variants.find(v => {
      const colorMatch = uniqueColors.length === 0 || v.color === selectedColor;
      const ageGroupMatch = availableAgeGroupsForColor.length === 0 || v.ageGroup === selectedAgeGroup;
      return colorMatch && ageGroupMatch;
    });
  }, [productData, selectedColor, selectedAgeGroup, uniqueColors.length, availableAgeGroupsForColor.length]);

  // Set initial selections and active image
  useEffect(() => {
    if (productData) {
      if (!activeImage && productData.images.length > 0) {
        setActiveImage(productData.images[0]);
      }
      if (uniqueColors.length > 0 && !selectedColor) {
        setSelectedColor(uniqueColors[0]);
      }
    }
  }, [productData, activeImage, uniqueColors, selectedColor]);
  
  // Update age group when color changes or on initial load
  useEffect(() => {
     if (availableAgeGroupsForColor.length > 0 && !selectedAgeGroup) {
        setSelectedAgeGroup(availableAgeGroupsForColor[0]);
     } else if (availableAgeGroupsForColor.length > 0 && !availableAgeGroupsForColor.includes(selectedAgeGroup!)) {
        setSelectedAgeGroup(availableAgeGroupsForColor[0]);
     } else if (availableAgeGroupsForColor.length === 0) {
        setSelectedAgeGroup(undefined);
     }
  }, [availableAgeGroupsForColor, selectedAgeGroup]);

  const productReviews = useMemo(() => allReviews.filter(r => r.productId === productData?.id), [productData]);

  const [recommendedProductsCollection] = useCollection(collection(firestore, 'products'));
  const recommendedProducts = useMemo(() => recommendedProductsCollection?.docs
    .map(doc => ({ id: doc.id, ...doc.data() } as Product))
    .filter(p => p.category === productData?.category && p.id !== productData?.id)
    .slice(0, 4) || [], [recommendedProductsCollection, productData]);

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
  
  if (!productData) {
    if (!productsLoading) {
      notFound();
    }
    return null;
  }
  
  const handleColorChange = (color: string) => {
    setSelectedColor(color);
  };
  
  const handleAgeGroupChange = (ageGroup: string) => {
    setSelectedAgeGroup(ageGroup);
  };
  
  const handleAddToCart = () => {
    if (selectedVariant) {
      addToCart(productData, 1, selectedVariant);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
        {/* Image Gallery */}
        <div className="flex flex-col gap-4">
          <Dialog>
            <DialogTrigger asChild>
              <div className="relative aspect-square w-full rounded-lg overflow-hidden cursor-zoom-in bg-muted">
                {activeImage?.url && (
                  <Image
                    src={activeImage.url}
                    alt={productData.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="max-w-3xl h-auto p-0">
               <VisuallyHidden>
                <DialogTitle>Enlarged product image: {productData.name}</DialogTitle>
               </VisuallyHidden>
               {activeImage?.url && <Image src={activeImage.url} alt={productData.name} width={1200} height={1200} className="object-contain rounded-lg" />}
            </DialogContent>
          </Dialog>
           <Carousel
            opts={{
              align: "start",
              loop: productData.images.length > 4,
            }}
            className="w-full"
          >
            <CarouselContent>
              {productData.images.map((img, index) => (
                <CarouselItem key={img.id || index} className="basis-1/3 md:basis-1/4">
                  <button
                    onClick={() => setActiveImage(img)}
                    className={cn(
                      'relative aspect-square rounded-md overflow-hidden ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring',
                      { 'ring-2 ring-primary': activeImage?.url === img.url }
                    )}
                  >
                    {img.url && <Image
                      src={img.url}
                      alt={`${productData.name} thumbnail ${index + 1}`}
                      fill
                      className="object-cover"
                    />}
                  </button>
                </CarouselItem>
              ))}
            </CarouselContent>
            {productData.images.length > 4 && (
              <>
                <CarouselPrevious />
                <CarouselNext />
              </>
            )}
          </Carousel>
        </div>

        {/* Product Info */}
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold">{productData.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <StarsRating rating={productData.rating || 0} />
            <span className="text-sm text-muted-foreground">{((productData.rating || 0)).toFixed(1)} ({productData.reviewCount || 0} reviews)</span>
          </div>
          <p className="text-3xl font-bold mt-4">
              {selectedVariant ? formatCurrency(selectedVariant.price) : getPriceRange(productData.variants)}
          </p>
          <p className="text-muted-foreground mt-4">{productData.description}</p>
          
          <Separator className="my-6" />

          {uniqueColors.length > 0 && (
            <div className="space-y-2 mb-4">
              <span className="font-semibold">Color:</span> <span className="text-muted-foreground">{selectedColor}</span>
              <div className="flex flex-wrap items-center gap-2">
              {uniqueColors.map(color => (
                <Button key={color} variant={selectedColor === color ? 'default' : 'outline'} onClick={() => handleColorChange(color!)}>
                  {color}
                </Button>
              ))}
              </div>
            </div>
          )}
          
          {availableAgeGroupsForColor.length > 0 && (
            <div className="space-y-2 mb-6">
              <span className="font-semibold">Age Group:</span> <span className="text-muted-foreground">{selectedAgeGroup}</span>
              <div className="flex flex-wrap items-center gap-2">
              {availableAgeGroupsForColor.map(ageGroup => (
                <Button key={ageGroup} variant={selectedAgeGroup === ageGroup ? 'default' : 'outline'} onClick={() => handleAgeGroupChange(ageGroup!)}>
                  {ageGroup}
                </Button>
              ))}
              </div>
            </div>
          )}

          {selectedVariant ? (
            <div className="flex items-center gap-4">
              <Button size="lg" onClick={handleAddToCart} disabled={selectedVariant.stock <= 0}>
                {selectedVariant.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </Button>
            </div>
          ) : (
             <Button size="lg" disabled>
                Unavailable
              </Button>
          )}
          
          <div className="mt-6 space-y-3 text-sm">
            {selectedVariant ? (
               selectedVariant.stock > 0 ? (
                 <div className="flex items-center gap-2">
                  <Check className="h-5 w-5 text-green-500" />
                  <span>In Stock ({selectedVariant.stock} available)</span>
                </div>
               ) : (
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-destructive" />
                  <span className="text-destructive">Out of Stock</span>
                </div>
               )
            ) : (
                <div className="flex items-center gap-2 text-muted-foreground">
                    Please select options to see availability.
                </div>
            )}
            <div className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-muted-foreground" />
              <span>Ships within 2-3 business days</span>
            </div>
          </div>
          
          <Accordion type="single" collapsible className="w-full mt-6">
            <AccordionItem value="features">
              <AccordionTrigger>Features</AccordionTrigger>
              <AccordionContent>
                <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                  {productData.features.map((feature, i) => <li key={i}>{feature}</li>)}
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
          {recommendedProducts.map(recProduct => (
            <ProductCard key={recProduct.id} product={recProduct} />
          ))}
        </div>
      </div>
    </div>
  );
}
