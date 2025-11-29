'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Product, ProductVariant } from '@/lib/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useCart } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/utils';
import Image from 'next/image';
import { Check, XCircle } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';

interface VariantSelectorProps {
  product: Product;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function VariantSelector({ product, isOpen, onOpenChange }: VariantSelectorProps) {
  const { addToCart } = useCart();
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const [selectedSize, setSelectedSize] = useState<string | undefined>(undefined);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(undefined);

  const uniqueColors = useMemo(() => Array.from(new Set(product.variants.map(v => v.color).filter(Boolean))), [product.variants]);
  
  const availableSizes = useMemo(() => {
    if (!selectedColor && uniqueColors.length > 0) return [];
    const sizes = product.variants
      .filter(v => v.color === selectedColor && v.size)
      .map(v => v.size!);
    return Array.from(new Set(sizes));
  }, [product.variants, selectedColor, uniqueColors]);

  useEffect(() => {
    if (isOpen && uniqueColors.length > 0 && !selectedColor) {
      setSelectedColor(uniqueColors[0]);
    }
  }, [isOpen, uniqueColors, selectedColor]);

  useEffect(() => {
    if (isOpen && availableSizes.length > 0 && !selectedSize) {
      setSelectedSize(availableSizes[0]);
    } else if (isOpen && availableSizes.length > 0 && !availableSizes.includes(selectedSize!)) {
      setSelectedSize(availableSizes[0]);
    } else if (availableSizes.length === 0) {
      setSelectedSize(undefined);
    }
  }, [isOpen, availableSizes, selectedSize]);

  useEffect(() => {
    const variant = product.variants.find(v => {
      const colorMatch = !uniqueColors.length || v.color === selectedColor;
      const sizeMatch = !availableSizes.length || v.size === selectedSize;
      return colorMatch && sizeMatch;
    });
    setSelectedVariant(variant);
  }, [selectedColor, selectedSize, product.variants, uniqueColors.length, availableSizes.length]);
  
  useEffect(() => {
    if (!isOpen) {
      setSelectedColor(undefined);
      setSelectedSize(undefined);
      setSelectedVariant(undefined);
    }
  }, [isOpen])

  const handleAddToCart = () => {
    if (selectedVariant) {
      addToCart(product, 1, selectedVariant);
      onOpenChange(false);
    }
  };

  const mainImage = product.images?.[0];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md p-0 grid grid-rows-[auto,1fr,auto] max-h-[90vh]">
        <DialogHeader className="p-6 pb-2 border-b">
          <DialogTitle>{product.name}</DialogTitle>
        </DialogHeader>

        <ScrollArea className="px-6 py-4">
          <div className="grid gap-4">
            <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-muted">
              {mainImage?.url && (
                <Image src={mainImage.url} alt={product.name} fill className="object-cover" />
              )}
            </div>
            
            <div className="space-y-4">
              {uniqueColors.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Color: <span className="text-muted-foreground">{selectedColor}</span></h4>
                  <div className="flex flex-wrap gap-2">
                    {uniqueColors.map(color => (
                      <Button
                        key={color}
                        variant={selectedColor === color ? 'default' : 'outline'}
                        onClick={() => setSelectedColor(color)}
                      >
                        {color}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {availableSizes.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Size: <span className="text-muted-foreground">{selectedSize}</span></h4>
                  <div className="flex flex-wrap gap-2">
                    {availableSizes.map(size => (
                      <Button
                        key={size}
                        variant={selectedSize === size ? 'default' : 'outline'}
                        onClick={() => setSelectedSize(size)}
                      >
                        {size}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="p-6 border-t flex-col items-stretch w-full">
          <div className="w-full space-y-4">
             {selectedVariant ? (
                <>
                    <div className="flex justify-between items-center text-lg font-bold">
                        <span>Price:</span>
                        <span>{formatCurrency(selectedVariant.price)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        {selectedVariant.stock > 0 ? (
                            <><Check className="h-5 w-5 text-green-500" /> <span>In Stock ({selectedVariant.stock} available)</span></>
                        ) : (
                            <><XCircle className="h-5 w-5 text-destructive" /> <span className="text-destructive">Out of Stock</span></>
                        )}
                    </div>
                </>
              ) : (
                <div className="text-center text-muted-foreground h-12 flex items-center justify-center">Select options to see price and availability.</div>
              )}

            <Button 
              className="w-full" 
              size="lg"
              onClick={handleAddToCart}
              disabled={!selectedVariant || selectedVariant.stock === 0}
            >
              Add to Cart
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
