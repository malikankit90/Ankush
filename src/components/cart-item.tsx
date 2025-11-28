"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
import type { CartItem as CartItemType } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { placeHolderImages } from "@/lib/placeholder-images";
import { QuantitySelector } from "./quantity-selector";
import { Button } from "./ui/button";
import { X } from "lucide-react";

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { removeFromCart } = useCart();
  const image = placeHolderImages.find(p => p.id === item.images[0].id);

  return (
    <div className="flex items-start gap-4">
      <div className="relative h-20 w-20 rounded-md overflow-hidden flex-shrink-0">
        {image && (
          <Image
            src={image.imageUrl}
            alt={item.name}
            fill
            className="object-cover"
            data-ai-hint={image.imageHint}
          />
        )}
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-sm">{item.name}</h3>
        <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
        <div className="mt-2">
          <QuantitySelector productId={item.id} />
        </div>
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => removeFromCart(item.id)}>
        <X className="h-4 w-4" />
        <span className="sr-only">Remove item</span>
      </Button>
    </div>
  );
}
