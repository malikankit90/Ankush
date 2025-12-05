
"use client";

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProductCard } from '@/components/product-card';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { FilterSidebar } from '@/components/filter-sidebar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SlidersHorizontal } from 'lucide-react';
import type { Product, Category } from '@/lib/types';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, getDocs, query, orderBy, limit, startAfter, DocumentData } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

const PRODUCTS_PER_PAGE = 8;

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState('newest');

  const firestore = useFirestore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));
  const categories = useMemo(() => categoriesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as Category })) || [], [categoriesCollection]);

  useEffect(() => {
    const fetchAllProducts = async () => {
      if (!firestore) return;
      setLoading(true);
      const productsRef = collection(firestore, 'products');
      const q = query(productsRef);
      const querySnapshot = await getDocs(q);
      const allFetchedProducts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setAllProducts(allFetchedProducts);
      setLoading(false);
    };

    fetchAllProducts();
  }, [firestore]);

  const filteredProducts = useMemo(() => {
    let filtered = [...allProducts];

    const categoryParam = searchParams.get('category');
    if (categoryParam) {
      const category = categories.find(c => c.slug === categoryParam);
      if (category) {
        filtered = filtered.filter(p => p.category === category.name);
      }
    }

    const brandParams = searchParams.getAll('brand');
    if (brandParams.length > 0) {
      filtered = filtered.filter(p => brandParams.includes(p.brand));
    }
    
    const ageGroupParams = searchParams.getAll('ageGroup');
    if (ageGroupParams.length > 0) {
      filtered = filtered.filter(p => p.variants?.some(v => ageGroupParams.includes(v.ageGroup)));
    }

    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    if (minPrice) {
      filtered = filtered.filter(p => p.variants?.some(v => v.price >= Number(minPrice)));
    }
    if (maxPrice) {
      filtered = filtered.filter(p => p.variants?.some(v => v.price <= Number(maxPrice)));
    }

    return filtered;
  }, [searchParams, allProducts, categories]);

  const sortedProducts = useMemo(() => {
    return [...filteredProducts].sort((a: Product, b: Product) => {
      const aPrice = (a.variants && a.variants[0]?.price) || 0;
      const bPrice = (b.variants && b.variants[0]?.price) || 0;
      switch (sortOrder) {
        case 'price-asc':
          return aPrice - bPrice;
        case 'price-desc':
          return bPrice - aPrice;
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        default: // newest
          return (b.id || '').localeCompare(a.id || '');
      }
    });
  }, [filteredProducts, sortOrder]);
  
  const totalPages = Math.ceil(sortedProducts.length / PRODUCTS_PER_PAGE);
  const paginatedProducts = sortedProducts.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchParams, sortOrder]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold">Our Products</h1>
        <p className="text-muted-foreground mt-2">Find everything you need for your little ones.</p>
      </div>

      <div className="flex gap-8">
        {/* Desktop Filters */}
        <aside className="hidden lg:block w-1/4 xl:w-1/5">
          <FilterSidebar />
        </aside>

        <main className="flex-1">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <p className="text-sm text-muted-foreground">Showing {paginatedProducts.length} of {filteredProducts.length} products</p>
            <div className="flex items-center gap-4">
              <div className="lg:hidden">
                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline"><SlidersHorizontal className="mr-2 h-4 w-4" />Filters</Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[300px]">
                    <SheetHeader>
                      <SheetTitle>Filters</SheetTitle>
                    </SheetHeader>
                    <FilterSidebar />
                  </SheetContent>
                </Sheet>
              </div>
              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="rating">Top Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Product Grid */}
          {loading && (
             <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: PRODUCTS_PER_PAGE }).map((_, i) => (
                <Card key={i}>
                  <Skeleton className="aspect-[4/3] w-full" />
                  <CardContent className="p-4 space-y-2">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-1/2" />
                    <div className="flex items-center justify-between pt-2">
                      <Skeleton className="h-6 w-1/4" />
                      <Skeleton className="h-10 w-10 rounded-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {!loading && paginatedProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {paginatedProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            !loading && <div className="flex flex-col items-center justify-center text-center h-96">
              <h3 className="text-2xl font-semibold">No Products Found</h3>
              <p className="text-muted-foreground mt-2">Try adjusting your filters to find what you're looking for.</p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center mt-12">
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </span>
                <Button variant="outline" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
