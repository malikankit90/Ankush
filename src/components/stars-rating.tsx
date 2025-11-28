import { Star, StarHalf, StarOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StarsRatingProps {
  rating: number;
  totalStars?: number;
  className?: string;
  iconSize?: number;
}

export function StarsRating({ rating, totalStars = 5, className, iconSize = 16 }: StarsRatingProps) {
  const fullStars = Math.floor(rating);
  const halfStar = rating % 1 >= 0.5;
  const emptyStars = totalStars - fullStars - (halfStar ? 1 : 0);

  return (
    <div className={cn('flex items-center gap-0.5 text-amber-500', className)}>
      {Array.from({ length: fullStars }, (_, i) => (
        <Star key={`full-${i}`} fill="currentColor" style={{ width: iconSize, height: iconSize }} />
      ))}
      {halfStar && <StarHalf fill="currentColor" style={{ width: iconSize, height: iconSize }} />}
      {Array.from({ length: emptyStars }, (_, i) => (
        <Star key={`empty-${i}`} className="text-muted-foreground/50" style={{ width: iconSize, height: iconSize }} />
      ))}
    </div>
  );
}
