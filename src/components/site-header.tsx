"use client";

import Link from "next/link";
import { Baby, Search, ShoppingBag, User, Menu, LogOut, LogIn, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { CartSheetContent } from "./cart-sheet";
import { categories } from "@/lib/data";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useUser } from "@/firebase";
import { getAuth, signOut } from "firebase/auth";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useWishlist } from "@/hooks/use-wishlist";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";

const SiteHeader = () => {
  const { itemCount } = useCart();
  const { wishlist } = useWishlist();
  const { user, loading } = useUser();
  const auth = getAuth();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      router.push(`/products?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        {/* Mobile Nav */}
        <div className="md:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle className="sr-only">Mobile Menu</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-4 mt-6">
                <Link href="/" className="font-semibold">Home</Link>
                {categories.map((category) => (
                  <Link href={`/products?category=${category.slug}`} key={category.id} className="text-muted-foreground hover:text-foreground">
                    {category.name}
                  </Link>
                ))}
                <Link href="/support" className="text-muted-foreground hover:text-foreground">Support</Link>
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop Logo & Nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Baby className="h-6 w-6 text-primary" />
            <span className="font-bold font-headline text-xl">Tiny Sprouts Emporium</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost">Categories</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {categories.map((category) => (
                  <DropdownMenuItem key={category.id} asChild>
                    <Link href={`/products?category=${category.slug}`}>{category.name}</Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link href="/products" className="text-muted-foreground transition-colors hover:text-foreground">
              All Products
            </Link>
            <Link href="/support" className="text-muted-foreground transition-colors hover:text-foreground">
              Support
            </Link>
          </nav>
        </div>
        
        {/* Mobile Logo */}
        <div className="md:hidden flex-1 flex justify-center">
          <Link href="/" className="flex items-center gap-2">
            <Baby className="h-6 w-6 text-primary" />
            <span className="font-bold font-headline text-lg">Tiny Sprouts</span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 md:gap-4">
           <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-sm items-center gap-2">
            <Input 
              type="search" 
              placeholder="Search products..." 
              className="h-9" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Button type="submit" size="icon" variant="ghost">
              <Search className="h-4 w-4" />
            </Button>
          </form>

          <div className="flex items-center gap-2">
             <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Avatar>
                    <AvatarImage src={user?.photoURL ?? undefined} />
                    <AvatarFallback>
                      {user ? user.email?.charAt(0).toUpperCase() : <User />}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {user ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className='flex items-center'>
                        <User className="mr-2 h-4 w-4" />
                        <span>My Account</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem>
                    <Link href="/login" className='flex items-center'>
                      <LogIn className="mr-2 h-4 w-4" />
                      <span>Log in</span>
                    </Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button asChild variant="outline" size="icon" className="relative">
              <Link href="/wishlist">
                <Heart />
                {wishlist.length > 0 && (
                  <Badge variant="destructive" className="absolute -right-2 -top-2 h-6 w-6 rounded-full p-0 flex items-center justify-center">
                    {wishlist.length}
                  </Badge>
                )}
                <span className="sr-only">Wishlist</span>
              </Link>
            </Button>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="relative">
                  <ShoppingBag />
                  {itemCount > 0 && (
                    <Badge variant="destructive" className="absolute -right-2 -top-2 h-6 w-6 rounded-full p-0 flex items-center justify-center">
                      {itemCount}
                    </Badge>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent>
                <CartSheetContent />
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
