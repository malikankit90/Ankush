'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFirestore } from '@/firebase';
import { collection, getDocs, query, where, documentId, QuerySnapshot, DocumentData } from 'firebase/firestore';
import { searchClient } from '@/lib/searchClient';
import type { Product } from '@/lib/types';

async function fetchProductsByIds(firestore: any, ids: string[]): Promise<Product[]> {
    if (!ids || ids.length === 0) {
        return [];
    }
    const productsRef = collection(firestore, 'products');
    const q = query(productsRef, where(documentId(), 'in', ids));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
}

export function useSearch() {
  const firestore = useFirestore();
  const [isInitialized, setIsInitialized] = useState(false);
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [autocompleteResults, setAutocompleteResults] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const queuedSearch = useRef<string | null>(null);

  const search = useCallback((query: string) => {
      if (!isInitialized) {
          queuedSearch.current = query;
          setIsSearching(true);
          return;
      }
      setIsSearching(true);
      setAutocompleteResults([]);
      searchClient.search(query);
  }, [isInitialized]);

  const autocomplete = useCallback((query: string) => {
      if (!isInitialized) return;
      if (query.trim().length > 1) {
          searchClient.autocomplete(query);
      } else {
          setAutocompleteResults([]);
      }
  }, [isInitialized]);

  useEffect(() => {
    if (!firestore) return;
    
    let destroyed = false;

    const messageHandler = async (e: MessageEvent) => {
        if (destroyed) return;
        if (e.data.type === 'searchResults') {
            setIsSearching(false);
            const results: { id: string }[] = e.data.payload || [];

            const mapped = results
                .map(r => allProducts.find(p => p.id === r.id) || null)
                .filter((p): p is Product => p !== null);

            setSearchResults(mapped);

            // As per instructions, detect and fetch any products that might be missing from local state
            const missingIds = results
                .map(r => r.id)
                .filter(id => !mapped.some(m => m.id === id));
            
            if (missingIds.length > 0) {
                const fetched = await fetchProductsByIds(firestore, missingIds);
                if (!destroyed) {
                    setAllProducts(prev => [...prev, ...fetched]);
                    const merged = [...mapped, ...fetched].reduce((acc, current) => {
                      if (!acc.find(item => item.id === current.id)) {
                          acc.push(current);
                      }
                      return acc;
                    }, [] as Product[]);
                    setSearchResults(merged);
                }
            }
        } else if (e.data.type === 'autocompleteResults') {
            setAutocompleteResults(e.data.payload);
        }
    };
    
    searchClient.onMessage(messageHandler);

    async function init() {
      // 1. Fetch all products from Firestore
      const productsQuery = collection(firestore, 'products');
      const querySnapshot = await getDocs(productsQuery);
      if (destroyed) return;

      const products = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setAllProducts(products);

      // 2. Prepare minimal index docs for the worker
      const indexDocs = products.map(p => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        category: p.category,
        brand: p.brand,
        features: p.features || [],
        variants: (p.variants || []).map(v => v.sku)
      }));

      // 3. Build index and wait for worker confirmation
      await new Promise<void>(resolve => {
        const indexCreationHandler = (e: MessageEvent) => {
          if (e.data?.type === 'indexCreated') {
            searchClient.offMessage(indexCreationHandler); // Clean up this specific listener
            resolve();
          }
        };
        searchClient.onMessage(indexCreationHandler);
        searchClient.createIndex(indexDocs);
      });

      if (!destroyed) {
        setIsInitialized(true);
        if (queuedSearch.current) {
          search(queuedSearch.current);
          queuedSearch.current = null;
        }
      }
    }

    init();

    return () => {
      destroyed = true;
      searchClient.offMessage(messageHandler);
    };
  }, [firestore, search]);


  return { isInitialized, searchResults, autocompleteResults, isSearching, setSearchResults, autocomplete, setAutocompleteResults, search };
}
