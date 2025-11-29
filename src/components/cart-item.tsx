
"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
import type { CartItem as CartItemType } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { placeHolderImages } from "@/lib/placeholder-images";
import { QuantitySelector } from "./quantity-selector";
import { Button } from "./ui/button";
import { X, Heart } from "lucide-react";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";

interface CartItemProps {
  item: CartItemType;
}

export function CartItem({ item }: CartItemProps) {
  const { removeFromCart } = useCart();
  const { addToWishlist, wishlist } = useWishlist();
  const { toast } = useToast();
  const image = placeHolderImages.find(p => p.id === item.images[0].id);

  const handleMoveToWishlist = () => {
    // Check if already in wishlist to avoid duplicates and unnecessary function calls
    if (!wishlist.some(wishlistItem => wishlistItem.productId === item.id)) {
      addToWishlist(item.id);
    }
    removeFromCart(item.id);
    toast({
      title: "Moved to Wishlist",
      description: `${item.name} has been moved to your wishlist.`,
    });
  }

  return (
    <div className="flex items-start gap-4">
      <div className="relative h-24 w-24 rounded-md overflow-hidden flex-shrink-0">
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
      <div className="flex-1 flex flex-col justify-between h-24">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-base leading-tight">{item.name}</h3>
            <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => removeFromCart(item.id)}>
            <X className="h-4 w-4" />
            <span className="sr-only">Remove item</span>
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-2">
          <QuantitySelector productId={item.id} />
          <Button variant="ghost" size="sm" onClick={handleMoveToWishlist} className="text-xs">
            <Heart className="mr-2 h-4 w-4" />
            Move to Wishlist
          </Button>
        </div>
      </div>
    </div>
  );
}
