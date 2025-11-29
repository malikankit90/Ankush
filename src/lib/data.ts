

import type { Product, Category, Brand, AgeGroup, Review, Image, ProductVariant } from './types';
import { placeHolderImages } from './placeholder-images';

export const categories: Category[] = [
  { id: '1', name: 'Newborn Essentials', slug: 'newborn-essentials', image: { id: 'cat-newborn' } },
  { id: '2', name: 'Baby Clothes', slug: 'baby-clothes', image: { id: 'cat-baby-clothes' } },
  { id: '3', name: 'Kids Clothes & Shoes', slug: 'kids-clothes-shoes', image: { id: 'cat-kids-clothes' } },
  { id: '4', name: 'Toys & Games', slug: 'toys-games', image: { id: 'cat-toys' } },
  { id: '5', name: 'Maternity Care', slug: 'maternity-care', image: { id: 'cat-maternity' } },
  { id: '6', name: 'Baby Gear', slug: 'baby-gear', image: { id: 'cat-gear' } },
];

export const brands: Brand[] = [
  { id: '1', name: 'Sprout & Co.' },
  { id: '2', name: 'Tiny Steps' },
  { id: '3', name: 'Dream Weaver' },
  { id: '4', name: 'MumsBest' },
];

export const ageGroups: AgeGroup[] = [
    { id: '1', name: 'Newborn (0-3m)' },
    { id: '2', name: 'Infant (3-12m)' },
    { id: '3', name: 'Toddler (1-3y)' },
    { id: '4', name: 'Kid (4+y)' },
    { id: '5', name: 'Maternity' },
];

const getImage = (id: string): Image => {
  const placeholder = placeHolderImages.find(p => p.id === id);
  if (!placeholder) {
    return { id, url: 'https://placehold.co/800x600', path: '' };
  }
  return { id, url: placeholder.imageUrl, path: '' };
};

const defaultVariants: ProductVariant[] = [{ sku: 'DEFAULT-01', price: 29.99, stock: 10, color: 'Default', size: 'One Size', ageGroup: 'Toddler (1-3y)' }];


export const products: Omit<Product, 'price' | 'stock'>[] = [
  {
    id: '1',
    slug: 'modern-baby-stroller',
    name: 'Modern Baby Stroller',
    description: 'A lightweight and durable stroller for the modern parent. Easy to fold and carry, with a spacious storage basket.',
    features: ['One-hand fold', 'Reclining seat', 'UV protection canopy', 'Large storage basket'],
    category: 'Baby Gear',
    brand: 'Sprout & Co.',
    rating: 4.8,
    reviewCount: 150,
    images: [getImage('stroller-1'), getImage('stroller-2')],
    variants: [{ sku: 'STR-MOD-01', price: 299.99, stock: 15, color: 'Grey', ageGroup: 'Infant (3-12m)' }],
    isFeatured: true,
  },
  {
    id: '2',
    slug: 'organic-cotton-onesie',
    name: 'Organic Cotton Onesie',
    description: 'Ultra-soft and breathable onesie made from 100% organic cotton. Perfect for sensitive skin.',
    features: ['100% GOTS certified organic cotton', 'Snap closures for easy changes', 'Tagless design for comfort'],
    category: 'Baby Clothes',
    brand: 'Tiny Steps',
    rating: 4.9,
    reviewCount: 320,
    images: [getImage('onesie-1'), getImage('onesie-2')],
    variants: [
        { sku: 'OC-ONE-NB-WHT', price: 24.99, stock: 20, color: 'White', size: 'Newborn', ageGroup: 'Newborn (0-3m)' },
        { sku: 'OC-ONE-03-WHT', price: 24.99, stock: 30, color: 'White', size: '0-3m', ageGroup: 'Newborn (0-3m)' },
    ],
    isFeatured: true,
  },
  {
    id: '3',
    slug: 'classic-rubber-ducky',
    name: 'Classic Rubber Ducky',
    description: 'A timeless bath toy that makes bath time fun. Made from natural, non-toxic rubber.',
    features: ['100% natural rubber', 'BPA and Phthalate-free', 'Floats upright', 'Squeaks when squeezed'],
    category: 'Toys & Games',
    brand: 'Sprout & Co.',
    rating: 4.7,
    reviewCount: 890,
    images: [getImage('ducky-1')],
    variants: [{ sku: 'RD-CLS-YLW', price: 7.99, stock: 200, ageGroup: 'Infant (3-12m)' }],
  },
  {
    id: '4',
    slug: 'convertible-wooden-crib',
    name: 'Convertible Wooden Crib',
    description: 'A beautiful and versatile crib that grows with your child, converting from a crib to a toddler bed.',
    features: ['Solid wood construction', 'Converts to toddler bed', 'Adjustable mattress height', 'Non-toxic finish'],
    category: 'Baby Gear',
    brand: 'Dream Weaver',
    rating: 4.9,
    reviewCount: 98,
    images: [getImage('crib-1')],
    variants: [{ sku: 'CRIB-CNV-NAT', price: 450.00, stock: 10, color: 'Natural', ageGroup: 'Newborn (0-3m)' }],
    isFeatured: true,
  },
  {
    id: '5',
    slug: 'flowy-maternity-dress',
    name: 'Flowy Maternity Dress',
    description: 'Stay stylish and comfortable throughout your pregnancy with this elegant and flowy maternity dress.',
    features: ['Soft, stretchable fabric', 'Empire waist design', 'Suitable for all trimesters'],
    category: 'Maternity Care',
    brand: 'MumsBest',
    rating: 4.6,
    reviewCount: 75,
    images: [getImage('maternity-dress-1')],
    variants: [
        { sku: 'MAT-DRS-FL-S', price: 79.99, stock: 15, size: 'S', ageGroup: 'Maternity' },
        { sku: 'MAT-DRS-FL-M', price: 79.99, stock: 15, size: 'M', ageGroup: 'Maternity' },
    ],
    isFeatured: true,
  },
  {
    id: '6',
    slug: 'colorful-building-blocks',
    name: 'Colorful Building Blocks',
    description: 'A 100-piece set of wooden building blocks to inspire creativity and develop fine motor skills.',
    features: ['100 wooden blocks in various shapes', 'Non-toxic, child-safe paint', 'Includes storage bag'],
    category: 'Toys & Games',
    brand: 'Sprout & Co.',
    rating: 4.8,
    reviewCount: 250,
    images: [getImage('blocks-1')],
    variants: [{ sku: 'BLK-WD-100', price: 49.99, stock: 80, ageGroup: 'Toddler (1-3y)' }],
  },
  {
    id: '7',
    slug: 'anti-colic-baby-bottle',
    name: 'Anti-Colic Baby Bottle',
    description: 'Designed to reduce colic, gas, and reflux. The natural-feeling nipple makes it easy to combine with breastfeeding.',
    features: ['Anti-colic valve system', 'BPA-free materials', 'Easy to clean and assemble'],
    category: 'Newborn Essentials',
    brand: 'MumsBest',
    rating: 4.7,
    reviewCount: 540,
    images: [getImage('baby-bottle-1')],
    variants: [{ sku: 'BTL-AC-250', price: 15.99, stock: 120, size: '250ml', ageGroup: 'Newborn (0-3m)' }],
  },
  {
    id: '8',
    slug: 'gentle-touch-massaging-cream',
    name: 'Gentle Touch Massaging Cream',
    description: 'A pack of 180 gentle, hypoallergenic and fragrance-free massaging cream for your baby\'s sensitive skin.',
    features: ['Hypoallergenic', 'Fragrance-free', '0% alcohol, parabens, & latex', 'Wetness indicator'],
    category: 'Newborn Essentials',
    brand: 'MumsBest',
    rating: 4.9,
    reviewCount: 1200,
    images: [getImage('massaging-cream-1')],
    variants: [{ sku: 'CRM-MSG-GNT', price: 45.99, stock: 300, ageGroup: 'Newborn (0-3m)' }],
  },
  {
    id: '9',
    slug: 'toddler-play-sneakers',
    name: 'Toddler Play Sneakers',
    description: 'Durable and comfortable sneakers for active toddlers. Features a flexible sole and easy-on velcro straps.',
    features: ['Velcro straps for easy wear', 'Flexible rubber sole', 'Breathable mesh upper'],
    category: 'Kids Clothes & Shoes',
    brand: 'Tiny Steps',
    rating: 4.6,
    reviewCount: 180,
    images: [getImage('kids-sneakers-1')],
    variants: [
        { sku: 'SNK-PL-TOD-5', price: 39.99, stock: 30, size: '5', ageGroup: 'Toddler (1-3y)' },
        { sku: 'SNK-PL-TOD-6', price: 39.99, stock: 30, size: '6', ageGroup: 'Toddler (1-3y)' },
    ],
  },
  {
    id: '10',
    slug: 'sleepy-stars-picture-book',
    name: 'Sleepy Stars Picture Book',
    description: 'A calming bedtime story with beautiful illustrations to help your little one drift off to sleep.',
    features: ['Hardcover board book', 'Soothing rhyming story', 'Vibrant illustrations'],
    category: 'Toys & Games',
    brand: 'Dream Weaver',
    rating: 4.9,
    reviewCount: 410,
    images: [getImage('picture-book-1')],
    variants: [{ sku: 'BK-SS-BRD', price: 12.99, stock: 150, ageGroup: 'Infant (3-12m)' }],
  },
  {
    id: '11',
    slug: 'secure-fit-car-seat',
    name: 'Secure-Fit Car Seat',
    description: 'A top-rated car seat with advanced safety features to protect your child on the road.',
    features: ['5-point harness system', 'Side-impact protection', 'Adjustable for growing children', 'LATCH system compatible'],
    category: 'Baby Gear',
    brand: 'Sprout & Co.',
    rating: 4.9,
    reviewCount: 210,
    images: [getImage('car-seat-1')],
    variants: [{ sku: 'CAR-SEAT-SEC-01', price: 199.99, stock: 25, ageGroup: 'Infant (3-12m)' }],
  },
  {
    id: '12',
    slug: 'modern-feeding-high-chair',
    name: 'Modern Feeding High Chair',
    description: 'A sleek and functional high chair that blends with your home decor. Easy to clean and adjust.',
    features: ['Removable tray', 'Adjustable height and footrest', 'Wipeable seat cushion', 'Sturdy wooden legs'],
    category: 'Baby Gear',
    brand: 'Dream Weaver',
    rating: 4.7,
    reviewCount: 130,
    images: [getImage('high-chair-1')],
    variants: [{ sku: 'HI-CHR-MOD-WD', price: 159.99, stock: 20, ageGroup: 'Infant (3-12m)' }],
  },
];

export const reviews: Review[] = [
    { id: '1', productId: '1', author: 'Jane D.', rating: 5, title: 'Best stroller ever!', comment: 'So lightweight and easy to maneuver. The one-hand fold is a game-changer. Highly recommend!', date: '2023-05-20' },
    { id: '2', productId: '1', author: 'Mike S.', rating: 4, title: 'Great, but a bit pricey', comment: 'Love the features and design, but it is on the expensive side. Still, quality is top-notch.', date: '2023-05-18' },
    { id: '3', productId: '2', author: 'Sarah P.', rating: 5, title: 'So soft!', comment: 'My baby has sensitive skin and these are the only onesies that don\'t cause irritation. Worth every penny.', date: '2023-06-01' },
];

export function getProducts() {
  // This function is now a bit misleading as it returns incomplete data.
  // It's kept for legacy purposes, but new logic should fetch from Firestore.
  return products.map(p => ({
    ...p,
    // Add default price/stock for components that haven't been updated yet.
    price: p.variants[0]?.price || 0,
    stock: p.variants.reduce((acc, v) => acc + v.stock, 0),
  })) as Product[];
}
