
"use client";

import { useCart } from "@/hooks/use-cart";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Minus, Plus } from "lucide-react";

interface QuantitySelectorProps {
  cartItemId: string;
}

export function QuantitySelector({ cartItemId }: QuantitySelectorProps) {
  const { cartItems, updateQuantity } = useCart();
  const item = cartItems.find((i) => i.id === cartItemId);
  const quantity = item ? item.quantity : 0;

  const handleUpdate = (newQuantity: number) => {
    updateQuantity(cartItemId, Math.max(0, newQuantity));
  };

  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8"
        onClick={() => handleUpdate(quantity - 1)}
        disabled={quantity <= 1}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <Input
        type="number"
        value={quantity}
        onChange={(e) => handleUpdate(parseInt(e.target.value, 10) || 0)}
        className="h-8 w-12 text-center"
        readOnly
      />
      <Button
        variant="outline"
        size="icon"
        className="h-8 w-8"
        onClick={() => handleUpdate(quantity + 1)}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
