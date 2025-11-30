
'use client';

import { useState, useEffect } from 'react';
import { useSearch } from '@/hooks/useSearch';
import { Input } from '@/components/ui/input';
import { ProductCard } from '@/components/product-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useSearchParams } from 'next/navigation';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  // This state helps us know if a search has been triggered by the user
  const [hasSearched, setHasSearched] = useState(false);
  const { isInitialized, search, searchResults, isSearching } = useSearch();

  useEffect(() => {
    if (isInitialized && initialQuery) {
      search(initialQuery);
      setHasSearched(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, initialQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    search(query);
    setHasSearched(true);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold">Search Products</h1>
        <p className="text-muted-foreground mt-2">Find exactly what you are looking for.</p>
      </div>

      <form onSubmit={handleSearch} className="max-w-xl mx-auto mb-8">
        <Input
          type="search"
          placeholder="Search for strollers, onesies, toys..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 text-lg"
        />
      </form>

      <div>
        {isSearching && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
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

        {!isSearching && searchResults.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {searchResults.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {!isSearching && searchResults.length === 0 && hasSearched && (
          <div className="text-center py-20 border-2 border-dashed rounded-lg">
            <h2 className="text-xl font-semibold">No results found for &quot;{query}&quot;</h2>
            <p className="mt-2 text-muted-foreground">Try a different search term.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
    return <SearchPageContent />;
}
