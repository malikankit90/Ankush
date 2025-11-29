
"use client";

import Image from "next/image";
import { useCart } from "@/hooks/use-cart";
import type { CartItem as CartItemType } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { placeHolderImages } from "@/lib/placeholder-images";
import { QuantitySelector } from "./quantity-selector";
import { Button } from "./ui/button";
import { X, Heart, Trash2 } from "lucide-react";
import { useWishlist } from "@/hooks/use-wishlist";
import { useToast } from "@/hooks/use-toast";

interface CartItemProps {
  item: CartItemType;
  isSheet?: boolean; // To differentiate between cart page and cart sheet
}

export function CartItem({ item, isSheet = false }: CartItemProps) {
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

  if (isSheet) {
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
        <div className="flex-1 flex flex-col justify-between h-20">
          <div>
            <h3 className="font-semibold text-sm leading-tight line-clamp-2">{item.name}</h3>
            <p className="text-xs text-muted-foreground">{formatCurrency(item.price)}</p>
          </div>
          <div className="flex items-center justify-between">
            <QuantitySelector productId={item.id} />
             <div className="flex items-center">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleMoveToWishlist}>
                  <Heart className="h-4 w-4" />
                  <span className="sr-only">Move to Wishlist</span>
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => removeFromCart(item.id)}>
                <Trash2 className="h-4 w-4" />
                <span className="sr-only">Remove item</span>
              </Button>
            </div>
          </div>
        </div>
    </div>
    )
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
        <div>
          <h3 className="font-semibold text-base leading-tight">{item.name}</h3>
          <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
        </div>
        <div className="flex items-center">
          <QuantitySelector productId={item.id} />
        </div>
      </div>
       <div className="flex flex-col justify-between items-end h-24 space-y-2">
          <p className="font-semibold">{formatCurrency(item.price * item.quantity)}</p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleMoveToWishlist} className="text-xs">
              <Heart className="mr-2 h-4 w-4" />
              Move to Wishlist
            </Button>
             <Button variant="outline" size="sm" onClick={() => removeFromCart(item.id)} className="text-xs">
              <Trash2 className="mr-2 h-4 w-4" />
              Remove
            </Button>
          </div>
        </div>
    </div>
  );
}
