

'use client';

import { useState, useEffect, use } from 'react';
import { useSearch } from '@/hooks/useSearch';
import { Input } from '@/components/ui/input';
import { ProductCard } from '@/components/product-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger, PopoverAnchor } from '@/components/ui/popover';
import { useDebounce } from '@/hooks/use-debounce';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [hasSearched, setHasSearched] = useState(false);
  const { isInitialized, search, searchResults, isSearching, setSearchResults, autocomplete, autocompleteResults } = useSearch();

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    if (isInitialized && initialQuery) {
      search(initialQuery);
      setHasSearched(true);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, initialQuery]);

  useEffect(() => {
    if (debouncedQuery) {
      autocomplete(debouncedQuery);
    }
  }, [debouncedQuery, autocomplete]);

  const handleSearch = (e: React.FormEvent, searchTerm: string = query) => {
    e.preventDefault();
    // Immediately clear old results and set searching state
    setHasSearched(false);
    setSearchResults([]);
    if (searchTerm.trim()) {
      search(searchTerm);
    }
  };
  
  useEffect(() => {
    // When a search completes (isSearching goes from true to false),
    // set hasSearched to true so we can decide whether to show the 'no results' message.
    if (!isSearching) {
      setHasSearched(true);
    }
  }, [isSearching])

  const handleSuggestionClick = (suggestion: string) => {
    setQuery(suggestion);
    // We need a synthetic event object for handleSearch
    const syntheticEvent = { preventDefault: () => {} } as React.FormEvent;
    handleSearch(syntheticEvent, suggestion);
  };

  const currentSearchTerm = query || initialQuery;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold">Search Products</h1>
        <p className="text-muted-foreground mt-2">Find exactly what you are looking for.</p>
      </div>

      <Popover open={autocompleteResults.length > 0 && query.length > 0}>
        <PopoverTrigger asChild>
          <form onSubmit={handleSearch} className="max-w-xl mx-auto mb-8 flex gap-2">
            <PopoverAnchor asChild>
                <Input
                type="search"
                placeholder="Search for strollers, onesies, toys..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-12 text-lg flex-1"
                />
            </PopoverAnchor>
            <Button type="submit" size="lg" disabled={isSearching}>
              {isSearching ? 'Searching...' : 'Search'}
            </Button>
          </form>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <div className="flex flex-col">
            {autocompleteResults.map((result, index) => (
              <button
                key={index}
                onClick={() => handleSuggestionClick(result)}
                className="text-left p-2 hover:bg-accent rounded-md"
              >
                {result}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>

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

        {!isSearching && searchResults.length === 0 && hasSearched && currentSearchTerm && (
          <div className="text-center py-20 border-2 border-dashed rounded-lg">
            <h2 className="text-xl font-semibold">No results found for &quot;{currentSearchTerm}&quot;</h2>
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
