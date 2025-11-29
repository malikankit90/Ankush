
"use client";

import { useState, useEffect } from 'react';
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
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { useDocument, useCollection } from 'react-firebase-hooks/firestore';
import { doc, collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import type { Product, Image as ProductImage, ProductVariant } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';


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

  const [productsCollection, productsLoading] = useCollection(collection(firestore, 'products'));
  const productDoc = productsCollection?.docs.find(doc => doc.data().slug === slug);
  
  const initialProduct = productDoc ? { id: productDoc.id, ...productDoc.data() } as Product : undefined;

  const [product, setProduct] = useState<Product | undefined>(initialProduct);
  const [activeImage, setActiveImage] = useState<ProductImage | undefined>(undefined);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);

  useEffect(() => {
    if (productDoc) {
      const productData = { id: productDoc.id, ...productDoc.data() } as Product;
      setProduct(productData);
      if (productData.images && productData.images.length > 0) {
        setActiveImage(productData.images[0]);
      }
      if (productData.variants && productData.variants.length > 0) {
        setSelectedVariant(productData.variants[0]);
      }
    }
  }, [productDoc]);


  const productReviews = allReviews.filter(r => r.productId === product?.id);

  const [recommendedProductsCollection] = useCollection(collection(firestore, 'products'));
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
    if (!productsLoading) {
      notFound();
    }
    return null;
  }
  
  const uniqueColors = Array.from(new Set(product.variants.map(v => v.color).filter(Boolean)));
  const uniqueAgeGroups = Array.from(new Set(product.variants.map(v => v.ageGroup).filter(Boolean)));

  const handleColorChange = (color: string) => {
    const firstVariantOfColor = product.variants.find(v => v.color === color);
    if(firstVariantOfColor) setSelectedVariant(firstVariantOfColor);
  };
  
  const handleAgeGroupChange = (ageGroup: string) => {
    const variantOfAgeGroup = product.variants.find(v => v.ageGroup === ageGroup && v.color === selectedVariant?.color);
    if(variantOfAgeGroup) setSelectedVariant(variantOfAgeGroup);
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
                    alt={product.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
              </div>
            </DialogTrigger>
            <DialogContent className="max-w-3xl h-auto p-0">
               {activeImage?.url && <Image src={activeImage.url} alt={product.name} width={1200} height={1200} className="object-contain rounded-lg" />}
            </DialogContent>
          </Dialog>
          <div className="grid grid-cols-4 gap-2">
            {product.images.map((img, index) => (
              <button
                key={img.url + index}
                onClick={() => setActiveImage(img)}
                className={`relative aspect-square rounded-md overflow-hidden ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring ${activeImage?.url === img.url ? 'ring-2 ring-primary' : ''}`}
              >
                {img.url && <Image
                  src={img.url}
                  alt={`${product.name} thumbnail ${index + 1}`}
                  fill
                  className="object-cover"
                />}
              </button>
            ))}
          </div>
        </div>

        {/* Product Info */}
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold">{product.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <StarsRating rating={product.rating} />
            <span className="text-sm text-muted-foreground">{product.rating.toFixed(1)} ({product.reviewCount} reviews)</span>
          </div>
          <p className="text-3xl font-bold mt-4">
              {selectedVariant ? formatCurrency(selectedVariant.price) : getPriceRange(product.variants)}
          </p>
          <p className="text-muted-foreground mt-4">{product.description}</p>
          
          <Separator className="my-6" />

          {uniqueColors.length > 0 && (
            <div className="flex items-center gap-4 mb-4">
              <span className="font-semibold">Color:</span>
              {uniqueColors.map(color => (
                <Button key={color} variant={selectedVariant?.color === color ? 'default' : 'outline'} onClick={() => handleColorChange(color!)}>
                  {color}
                </Button>
              ))}
            </div>
          )}
          
          {uniqueAgeGroups.length > 0 && (
            <div className="flex items-center gap-4 mb-6">
              <span className="font-semibold">Age Group:</span>
              {uniqueAgeGroups.map(ageGroup => (
                <Button key={ageGroup} variant={selectedVariant?.ageGroup === ageGroup ? 'default' : 'outline'} onClick={() => handleAgeGroupChange(ageGroup!)}>
                  {ageGroup}
                </Button>
              ))}
            </div>
          )}

          {selectedVariant && selectedVariant.stock > 0 ? (
            <div className="flex items-center gap-4">
              <Button size="lg" onClick={() => addToCart(product, 1)}>
                Add to Cart
              </Button>
            </div>
          ) : (
             <Button size="lg" disabled>
                Out of Stock
              </Button>
          )}
          
          <div className="mt-6 space-y-3 text-sm">
            {selectedVariant && selectedVariant.stock > 0 ? (
               <div className="flex items-center gap-2">
                <Check className="h-5 w-5 text-green-500" />
                <span>In Stock ({selectedVariant.stock} available)</span>
              </div>
            ) : (
               <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-destructive" />
                <span className="text-destructive">Out of Stock</span>
              </div>
            )}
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
          {recommendedProducts.map(recProduct => (
            <ProductCard key={recProduct.id} product={recProduct} />
          ))}
        </div>
      </div>
    </div>
  );
}
