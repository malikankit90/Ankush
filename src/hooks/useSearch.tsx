

'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useFirestore } from '@/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { searchClient } from '@/lib/searchClient';
import type { Product } from '@/lib/types';

export function useSearch() {
  const firestore = useFirestore();
  const [isInitialized, setIsInitialized] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [autocompleteResults, setAutocompleteResults] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Memoize the products array to prevent re-fetching on every render
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    async function fetchAndIndexProducts() {
      if (!firestore || allProducts.length > 0) return; // Only run once
      
      console.log('Fetching products for search index...');
      const productsQuery = collection(firestore, 'products');
      const querySnapshot = await getDocs(productsQuery);
      const products = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setAllProducts(products);

      // Create a minimal index for the worker
      const indexableDocs = products.map(p => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        category: p.category,
        brand: p.brand,
        features: p.features,
        // Safely map variants, defaulting to an empty array if undefined
        variants: (p.variants || []).map(v => v.sku), // index SKUs
      }));

      searchClient.createIndex(indexableDocs);
    }
    
    fetchAndIndexProducts();

    const handleMessage = (e: MessageEvent) => {
        if (e.data.type === 'searchResults') {
            setIsSearching(false);
            // Rehydrate full product data from the in-memory store
            const fullResults = e.data.payload.map((res: { id: string; }) => {
                const fullProduct = allProducts.find(p => p.id === res.id);
                return fullProduct || res;
            });
            setSearchResults(fullResults);
        }
        if (e.data.type === 'autocompleteResults') {
            setAutocompleteResults(e.data.payload);
        }
    };
    
    searchClient.onMessage(handleMessage);
    setIsInitialized(true);

    return () => {
        searchClient.offMessage(handleMessage);
    }
  }, [firestore, allProducts]);

  const search = useCallback((query: string) => {
    setIsSearching(true);
    setAutocompleteResults([]); // Hide autocomplete when a full search is submitted
    searchClient.search(query);
  }, []);
  
  const autocomplete = useCallback((query: string) => {
      if(query.trim().length > 1) {
          searchClient.autocomplete(query);
      } else {
          setAutocompleteResults([]);
      }
  }, []);


  return { isInitialized, search, searchResults, isSearching, setSearchResults, autocomplete, autocompleteResults, setAutocompleteResults };
}
