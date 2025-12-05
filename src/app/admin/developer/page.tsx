
'use client';

import { DataMigration } from '@/components/admin/developer/data-migration';
import { DataValidation } from '@/components/admin/developer/data-validation';

export default function DeveloperPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Developer Tools</h1>
        <p className="text-muted-foreground">
          Tools for validating and migrating your application data.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-8 items-start">
        <DataValidation />
        <DataMigration />
      </div>
    </div>
  );
}
