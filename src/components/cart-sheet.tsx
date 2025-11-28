"use client";

import { useCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import { CartItem } from "./cart-item";
import { ShoppingBag } from "lucide-react";

export function CartSheetContent() {
  const { cartItems, itemCount, cartTotal } = useCart();

  return (
    <>
      <SheetHeader>
        <SheetTitle>Shopping Cart ({itemCount})</SheetTitle>
      </SheetHeader>
      {itemCount > 0 ? (
        <div className="flex h-full flex-col justify-between">
          <ScrollArea className="flex-1 pr-4">
            <div className="flex flex-col gap-4 py-4">
              {cartItems.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>
          </ScrollArea>
          <SheetFooter className="mt-auto flex-col space-y-4">
            <div className="flex justify-between items-center font-semibold text-lg">
              <span>Subtotal</span>
              <span>{formatCurrency(cartTotal)}</span>
            </div>
            <div className="flex flex-col gap-2">
              <Button asChild>
                <Link href="/checkout">Proceed to Checkout</Link>Animate
              </Button>
              <Button variant="outline" asChild>
                <Link href="/cart">View Cart</Link>
              </Button>
            </div>
          </SheetFooter>
        </div>
      ) : (
        <div className="flex h-full flex-col items-center justify-center space-y-4">
          <ShoppingBag className="h-24 w-24 text-muted-foreground" />
          <p className="text-muted-foreground">Your cart is empty.</p>
          <Button asChild>
            <Link href="/products">Start Shopping</Link>
          </Button>
        </div>
      )}
    </>
  );
}
