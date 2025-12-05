'use client';

import dynamic from 'next/dynamic';
import { Skeleton } from './ui/skeleton';

export const ChildProfileManager = dynamic(
  () => import('./child-profile-manager').then(mod => mod.ChildProfileManager),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    ),
  }
);
