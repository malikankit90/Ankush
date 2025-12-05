
"use client";

import Image from 'next/image';
import Link from 'next/link';
import type { Product, ProductVariant } from '@/lib/types';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { formatCurrency, cn } from '@/lib/utils';
import { StarsRating } from './stars-rating';
import { useCart } from '@/hooks/use-cart';
import { ShoppingCart, Heart, Minus, XCircle } from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';
import { Badge } from './ui/badge';
import { useMemo, useState } from 'react';
import { VariantSelector } from './variant-selector';


interface ProductCardProps {
  product: Product;
}

const colorMap: { [key: string]: string } = {
  'White': 'bg-white border',
  'Grey': 'bg-gray-400',
  'Natural': 'bg-amber-100',
  'Red': 'bg-red-500',
  'Blue': 'bg-blue-500',
  'Green': 'bg-green-500',
  'Black': 'bg-black',
  'Beige': 'bg-beige',
  'Navy Blue': 'bg-navy-blue',
  'Yellow': 'bg-yellow-400',
  'Pink': 'bg-pink-400',
  'Purple': 'bg-purple-500',
  'Orange': 'bg-orange-500',
};


export function ProductCard({ product }: ProductCardProps) {
  const { addToCart, removeFromCart, cartItems } = useCart();
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const image = product.images?.[0];

  const [isVariantSelectorOpen, setIsVariantSelectorOpen] = useState(false);

  const isInWishlist = wishlist.some(item => item.productId === product.id);
  
  const variants = product?.variants ?? [];
  const hasMultipleVariants = variants.length > 1;

  // An item is in cart if any of its variants are in the cart
  const cartItem = cartItems.find(item => item.productId === product.id);
  const isInCart = !!cartItem;
  
  const totalStock = useMemo(() => {
    if (variants.length === 0) return 0;
    return variants.reduce((total, v) => total + (v?.stock ?? 0), 0);
  }, [variants]);

  const minPrice = useMemo(() => {
    if (variants.length === 0) return null;
    const prices = variants.map(v => Number(v.price) || Infinity);
    return Math.min(...prices);
  }, [variants]);

  const displayPrice = useMemo(() => {
    if (minPrice === null || !isFinite(minPrice)) {
      return "Price not available";
    }
    const priceText = formatCurrency(minPrice);
    return variants.length > 1 ? `From ${priceText}` : priceText;
  }, [minPrice, variants.length]);

  const handleWishlistToggle = () => {
    if (isInWishlist) {
      removeFromWishlist(product.id);
    } else {
      addToWishlist(product.id);
    }
  };

  const handleCartClick = () => {
    if (totalStock <= 0 || !product.variants) return;

    if (hasMultipleVariants) {
        setIsVariantSelectorOpen(true);
    } else {
        // If only one variant, add/remove directly
        if (isInCart) {
            removeFromCart(product.id, product.variants[0].sku);
        } else {
            addToCart(product, 1, product.variants[0]);
            if (isInWishlist) {
                removeFromWishlist(product.id);
            }
        }
    }
  };
  
  const availableColors = useMemo(() => {
    if (variants.length === 0) return [];
    const colors = variants.map(v => v.color).filter(Boolean);
    return Array.from(new Set(colors as string[]));
  }, [variants]);
  
  const availableAgeGroups = useMemo(() => {
    if (variants.length === 0) return [];
    const ageGroups = variants.map(v => v.ageGroup).filter(Boolean);
    return Array.from(new Set(ageGroups as string[]));
  }, [variants]);

  // Defensive check for a valid image URL
  const isValidImageUrl = (url: any): url is string => {
    return typeof url === 'string' && (url.startsWith('http') || url.startsWith('/'));
  };

  return (
    <>
    <Card className="group overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 relative">
       <Button
        size="icon"
        variant="ghost"
        className="absolute top-2 right-2 z-10 rounded-full h-9 w-9 hover:bg-rose-100 dark:hover:bg-rose-900/50"
        onClick={handleWishlistToggle}
      >
        <Heart className={cn("h-5 w-5", isInWishlist ? "text-primary fill-current" : "text-muted-foreground")} />
        <span className="sr-only">Add to wishlist</span>
      </Button>
      
      {variants.length > 0 && (
        <Badge 
          variant={totalStock > 10 ? 'secondary' : totalStock > 0 ? 'default' : 'destructive'} 
          className="absolute top-3 left-3 z-10"
        >
          {totalStock > 0 ? `${totalStock} in stock` : 'Out of Stock'}
        </Badge>
      )}

      <CardContent className="p-0">
        <Link href={`/products/${product.slug}`}>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
            {isValidImageUrl(image?.url) && (
              <Image
                src={image.url}
                alt={product.name}
                fill
                className={cn("object-cover transition-transform duration-300 group-hover:scale-105", totalStock <= 0 && "grayscale")}
                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
              />
            )}
          </div>
        </Link>
        <div className="p-4 space-y-3">
          <Link href={`/products/${product.slug}`}>
            <h3 className="font-semibold text-lg leading-tight truncate">{product.name}</h3>
          </Link>

          <div className="space-y-2">
            {availableColors.length > 0 && (
              <div className="flex items-center gap-2 h-5">
                <span className="text-xs font-medium text-muted-foreground w-12">Colors</span>
                {availableColors.slice(0, 5).map(color => (
                  <span key={color} title={color} className={cn("h-4 w-4 rounded-full", colorMap[color!] || 'bg-gray-200 border')} />
                ))}
                {availableColors.length > 5 && (
                  <span className="text-xs text-muted-foreground">+{availableColors.length - 5}</span>
                )}
              </div>
            )}
            {availableAgeGroups.length > 0 && (
                <div className="flex items-center gap-2 h-5">
                    <span className="text-xs font-medium text-muted-foreground w-12">Ages</span>
                    <div className="flex flex-wrap gap-1">
                        {availableAgeGroups.slice(0,2).map(age => (
                            <Badge key={age} variant="outline" className="text-xs px-1.5 py-0">{age}</Badge>
                        ))}
                        {availableAgeGroups.length > 2 && (
                            <Badge variant="outline" className="text-xs px-1.5 py-0">+{availableAgeGroups.length - 2}</Badge>
                        )}
                    </div>
                </div>
            )}
           </div>

          <div className="flex items-center gap-2 text-sm pt-1">
            <StarsRating rating={product.rating || 0} />
            <span className="text-muted-foreground">({product.reviewCount || 0})</span>
          </div>

          <div className="flex items-center justify-between">
            <p className="font-bold text-xl">
              {displayPrice}
            </p>
            {totalStock > 0 ? (
                <Button size="icon" onClick={handleCartClick} variant={isInCart && !hasMultipleVariants ? 'destructive' : 'default'}>
                  {isInCart && !hasMultipleVariants ? <Minus className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
                  <span className="sr-only">{isInCart && !hasMultipleVariants ? 'Remove from cart' : 'Add to cart'}</span>
                </Button>
            ) : (
                <Button size="icon" disabled variant="outline">
                    <XCircle className="h-5 w-5" />
                    <span className="sr-only">Out of stock</span>
                </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
    {hasMultipleVariants && product.variants && <VariantSelector product={product} isOpen={isVariantSelectorOpen} onOpenChange={setIsVariantSelectorOpen} />}
    </>
  );
}
