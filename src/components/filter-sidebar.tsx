
"use client";

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';

export function FilterSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firestore = useFirestore();

  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));
  const categories = useMemo(() => categoriesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as { name: string; slug: string; } })) || [], [categoriesCollection]);

  const [brandsCollection] = useCollection(collection(firestore, 'brands'));
  const brands = useMemo(() => brandsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as { name: string; } })) || [], [brandsCollection]);

  const [ageGroupsCollection] = useCollection(collection(firestore, 'ageGroups'));
  const ageGroups = useMemo(() => ageGroupsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() as { name: string; } })) || [], [ageGroupsCollection]);


  const createQueryString = useCallback(
    (name: string, value: string, isMulti: boolean) => {
      const params = new URLSearchParams(searchParams.toString());
      if (isMulti) {
        const currentValues = params.getAll(name);
        if (currentValues.includes(value)) {
          const newValues = currentValues.filter(v => v !== value);
          params.delete(name);
          newValues.forEach(v => params.append(name, v));
        } else {
          params.append(name, value);
        }
      } else {
        if (params.get(name) === value) {
          params.delete(name);
        } else {
          params.set(name, value);
        }
      }
      return params.toString();
    },
    [searchParams]
  );
  
  const handleClearFilters = () => {
    router.push(pathname);
  }
  
  const selectedBrands = searchParams.getAll('brand');
  const selectedAgeGroups = searchParams.getAll('ageGroup');
  const minPrice = Number(searchParams.get('minPrice')) || 0;
  const maxPrice = Number(searchParams.get('maxPrice')) || 500;


  const handlePriceChange = (value: number[]) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('minPrice', String(value[0]));
    params.set('maxPrice', String(value[1]));
    router.push(pathname + '?' + params.toString());
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Filters</h2>
        <Button variant="ghost" size="sm" onClick={handleClearFilters}>Clear all</Button>
      </div>
      <Accordion type="multiple" defaultValue={['category', 'price']} className="w-full">
        <AccordionItem value="category">
          <AccordionTrigger>Category</AccordionTrigger>
          <AccordionContent className="space-y-2">
            {categories.map(category => (
              <div key={category.id} className="flex items-center gap-2">
                <Checkbox 
                  id={`cat-${category.id}`} 
                  checked={searchParams.get('category') === category.slug}
                  onCheckedChange={() => router.push(pathname + '?' + createQueryString('category', category.slug, false))}
                />
                <Label htmlFor={`cat-${category.id}`}>{category.name}</Label>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="brand">
          <AccordionTrigger>Brand</AccordionTrigger>
          <AccordionContent className="space-y-2">
            {brands.map(brand => (
              <div key={brand.id} className="flex items-center gap-2">
                <Checkbox 
                  id={`brand-${brand.id}`} 
                  checked={selectedBrands.includes(brand.name)}
                  onCheckedChange={() => router.push(pathname + '?' + createQueryString('brand', brand.name, true))}
                />
                <Label htmlFor={`brand-${brand.id}`}>{brand.name}</Label>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="age">
          <AccordionTrigger>Age Group</AccordionTrigger>
          <AccordionContent className="space-y-2">
            {ageGroups.map(age => (
              <div key={age.id} className="flex items-center gap-2">
                <Checkbox 
                  id={`age-${age.id}`}
                  checked={selectedAgeGroups.includes(age.name)}
                  onCheckedChange={() => router.push(pathname + '?' + createQueryString('ageGroup', age.name, true))}
                />
                <Label htmlFor={`age-${age.id}`}>{age.name}</Label>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="price">
          <AccordionTrigger>Price</AccordionTrigger>
          <AccordionContent className="pt-4">
            <Slider
              defaultValue={[minPrice, maxPrice]}
              max={500}
              step={10}
              onValueCommit={handlePriceChange}
            />
            <div className="flex justify-between text-sm text-muted-foreground mt-2">
              <span>{formatCurrency(minPrice)}</span>
              <span>{formatCurrency(maxPrice)}</span>
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
