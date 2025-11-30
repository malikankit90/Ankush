

"use client";

import Link from "next/link";
import { Baby, Search, ShoppingBag, User, Menu, LogOut, LogIn, Heart, ChevronsUpDown, ShoppingBasket, Shield, Tags, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/hooks/use-cart";
import { CartSheetContent } from "./cart-sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { useUser, useFirestore } from "@/firebase";
import { getAuth, signOut } from "firebase/auth";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useWishlist } from "@/hooks/use-wishlist";
import { useRouter } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import { collection, onSnapshot } from 'firebase/firestore';
import type { Child, Category } from "@/lib/types";
import { useShoppingFor } from "@/hooks/use-shopping-for";
import { Separator } from "./ui/separator";
import { cn } from "@/lib/utils";
import { Skeleton } from "./ui/skeleton";
import { useCollection } from "react-firebase-hooks/firestore";
import { useSearch } from "@/hooks/useSearch";
import { useDebounce } from "@/hooks/use-debounce";
import { Popover, PopoverContent, PopoverTrigger, PopoverAnchor } from "@/components/ui/popover";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";


const SiteHeader = () => {
  const { itemCount } = useCart();
  const { wishlist } = useWishlist();
  const { user, loading } = useUser();
  const auth = getAuth();
  const router = useRouter();
  const firestore = useFirestore();
  const [searchTerm, setSearchTerm] = useState('');
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  
  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));
  const categories = useMemo(() => categoriesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as Category })) || [], [categoriesCollection]);


  const [children, setChildren] = useState<Child[]>([]);
  const { selectedChildId, setSelectedChildId, getSelectedChild } = useShoppingFor();
  const selectedChild = getSelectedChild();

  const { autocomplete, autocompleteResults, setAutocompleteResults } = useSearch();
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  useEffect(() => {
    if (debouncedSearchTerm) {
      autocomplete(debouncedSearchTerm);
    } else {
      setAutocompleteResults([]);
    }
  }, [debouncedSearchTerm, autocomplete, setAutocompleteResults]);

  useEffect(() => {
    if (user && firestore) {
      const childrenRef = collection(firestore, `users/${user.uid}/children`);
      const unsubscribe = onSnapshot(childrenRef, (snapshot) => {
        const childrenData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Child));
        setChildren(childrenData);
      });
      return () => unsubscribe();
    } else {
      setChildren([]);
    }
  }, [user, firestore]);

  const handleSignOut = () => {
    signOut(auth);
  };

  const handleSearchSubmit = (e: React.FormEvent, term: string = searchTerm) => {
    e.preventDefault();
    if (term.trim()) {
      router.push(`/search?q=${encodeURIComponent(term.trim())}`);
      setSearchTerm('');
      setIsMobileSearchOpen(false);
      setAutocompleteResults([]);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchTerm(suggestion);
    const syntheticEvent = { preventDefault: () => {} } as React.FormEvent;
    handleSearchSubmit(syntheticEvent, suggestion);
  };
  
  const ShoppingForSelector = ({ isMobile = false }: { isMobile?: boolean }) => {
    if (!user || children.length === 0) return null;

    if (isMobile) {
      return (
        <div className="pt-4">
          <Separator />
          <div className="py-4">
            <p className="font-semibold px-2 mb-2">Shopping for?</p>
            <div className="flex flex-col gap-1">
              <SheetClose asChild>
                <Button 
                  variant="ghost" 
                  className={cn("w-full justify-start", !selectedChildId && "bg-accent")}
                  onClick={() => setSelectedChildId(null)}
                >
                  Everyone
                </Button>
              </SheetClose>
              {children.map(child => (
                <SheetClose asChild key={child.id}>
                  <Button 
                    variant="ghost" 
                    className={cn("w-full justify-start", selectedChildId === child.id && "bg-accent")}
                    onClick={() => setSelectedChildId(child.id)}
                  >
                    {child.name}
                  </Button>
                </SheetClose>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return (
       <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            <span>Shopping for: {selectedChild ? selectedChild.name : 'Everyone'}</span>
            <ChevronsUpDown className="ml-2 h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Who are you shopping for?</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup value={selectedChildId || 'everyone'} onValueChange={(val) => setSelectedChildId(val === 'everyone' ? null : val)}>
            <DropdownMenuRadioItem value="everyone">Everyone</DropdownMenuRadioItem>
            {children.map(child => (
              <DropdownMenuRadioItem key={child.id} value={child.id}>{child.name}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };


  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        {/* Mobile Nav */}
        <div className="md:hidden flex items-center">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="left">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-4 mt-6">
                <SheetClose asChild>
                  <Link href="/" className="font-semibold">Home</Link>
                </SheetClose>
                {categories.map((category) => (
                   <SheetClose asChild key={category.id}>
                    <Link href={`/products?category=${category.slug}`} className="text-muted-foreground hover:text-foreground">
                      {category.name}
                    </Link>
                  </SheetClose>
                ))}
                 <SheetClose asChild>
                  <Link href="/support" className="text-muted-foreground hover:text-foreground">Support</Link>
                 </SheetClose>
              </nav>
              <ShoppingForSelector isMobile />
            </SheetContent>
          </Sheet>
        </div>

        {/* Desktop Logo & Nav */}
        <div className="hidden md:flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Baby className="h-6 w-6 text-primary" />
            <span className="font-bold font-headline text-xl">LaInfante</span>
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
            <span className="font-bold font-headline text-lg">LaInfante</span>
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
            {/* Mobile Search */}
            <div className="md:hidden">
              <Sheet open={isMobileSearchOpen} onOpenChange={setIsMobileSearchOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Search className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                 <SheetContent side="top" className="p-0">
                    <SheetHeader className="p-4 border-b">
                      <VisuallyHidden>
                        <SheetTitle>Search</SheetTitle>
                      </VisuallyHidden>
                       <Popover open={autocompleteResults.length > 0 && searchTerm.length > 0} onOpenChange={() => {}}>
                          <form onSubmit={handleSearchSubmit} className="flex gap-2 items-center">
                            <PopoverAnchor asChild>
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        type="search"
                                        placeholder="Search for strollers, toys..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="h-11 w-full pl-10"
                                        autoFocus
                                    />
                                </div>
                            </PopoverAnchor>
                             <SheetClose asChild>
                                <Button type="submit" variant="ghost" size="icon">
                                    <Search className="h-5 w-5" />
                                </Button>
                             </SheetClose>
                          </form>
                          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-1" align="start">
                            <div className="flex flex-col">
                              {autocompleteResults.map((result, index) => (
                                <button
                                  key={index}
                                  onClick={() => handleSuggestionClick(result)}
                                  className="text-left p-2 hover:bg-accent rounded-md text-sm"
                                >
                                  {result}
                                </button>
                              ))}
                            </div>
                          </PopoverContent>
                      </Popover>
                    </SheetHeader>
                </SheetContent>
              </Sheet>
            </div>

             <div className="hidden md:flex">
              <ShoppingForSelector />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                  {loading ? (
                    <Skeleton className="h-8 w-8 rounded-full" />
                  ) : user ? (
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? 'User'} />
                      <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {user ? (
                  <>
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <User className="mr-2 h-4 w-4" />
                        <span>My Account</span>
                      </Link>
                    </DropdownMenuItem>
                     <DropdownMenuItem asChild>
                      <Link href="/orders">
                        <ShoppingBasket className="mr-2 h-4 w-4" />
                        <span>My Orders</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/wishlist">
                        <Heart className="mr-2 h-4 w-4" />
                        <span>My Wishlist</span>
                      </Link>
                    </DropdownMenuItem>
                    {user.role === 'admin' && (
                       <DropdownMenuItem asChild>
                        <Link href="/admin">
                          <Shield className="mr-2 h-4 w-4" />
                          <span>Admin</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem asChild>
                    <Link href="/login">
                        <LogIn className="mr-2 h-4 w-4" />
                        <span>Log in</span>
                    </Link>
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button asChild variant="ghost" size="icon" className="relative">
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
                <Button variant="ghost" size="icon" className="relative">
                  <ShoppingBag />
                  {itemCount > 0 && (
                    <Badge variant="destructive" className="absolute -right-2 -top-2 h-6 w-6 rounded-full p-0 flex items-center justify-center">
                      {itemCount}
                    </Badge>
                  )}
                  <span className="sr-only">Shopping Cart</span>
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
