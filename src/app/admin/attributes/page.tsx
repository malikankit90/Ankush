
'use client';

import { AttributeManager } from '@/components/admin/attribute-manager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function AttributesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Attributes</h1>
        <p className="text-muted-foreground">
          Manage the categories, brands, and age groups for your products.
        </p>
      </div>

      <Tabs defaultValue="categories" className="w-full">
        <TabsList>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="brands">Brands</TabsTrigger>
          <TabsTrigger value="age-groups">Age Groups</TabsTrigger>
        </TabsList>
        <TabsContent value="categories">
          <AttributeManager
            collectionName="categories"
            attributeName="Category"
            attributeNamePlural="Categories"
          />
        </TabsContent>
        <TabsContent value="brands">
          <AttributeManager
            collectionName="brands"
            attributeName="Brand"
            attributeNamePlural="Brands"
          />
        </TabsContent>
        <TabsContent value="age-groups">
           <AttributeManager
            collectionName="ageGroups"
            attributeName="Age Group"
            attributeNamePlural="Age Groups"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
