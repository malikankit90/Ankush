import Link from 'next/link';
import { Baby, Twitter, Facebook, Instagram } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';

const SiteFooter = () => {
  return (
    <footer className="bg-secondary text-secondary-foreground mt-12 md:mt-20">
      <div className="container py-12 px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2 mb-2">
              <Baby className="h-7 w-7 text-primary" />
              <span className="font-bold font-headline text-2xl">Tiny Sprouts</span>
            </Link>
            <p className="text-sm">Nurturing your little ones with the best products, from birth to beyond.</p>
            <div className="flex gap-4 mt-2">
              <Link href="#" aria-label="Twitter"><Twitter className="h-5 w-5 hover:text-primary transition-colors" /></Link>
              <Link href="#" aria-label="Facebook"><Facebook className="h-5 w-5 hover:text-primary transition-colors" /></Link>
              <Link href="#" aria-label="Instagram"><Instagram className="h-5 w-5 hover:text-primary transition-colors" /></Link>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Shop</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/products" className="hover:text-primary transition-colors">All Products</Link></li>
              <li><Link href="/products?category=newborn-essentials" className="hover:text-primary transition-colors">Newborn</Link></li>
              <li><Link href="/products?category=baby-clothes" className="hover:text-primary transition-colors">Baby</Link></li>
              <li><Link href="/products?category=kids-clothes-shoes" className="hover:text-primary transition-colors">Kids</Link></li>
              <li><Link href="/products?category=maternity-care" className="hover:text-primary transition-colors">Maternity</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Support</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/support" className="hover:text-primary transition-colors">Contact Us</Link></li>
              <li><Link href="/support" className="hover:text-primary transition-colors">FAQs</Link></li>
              <li><Link href="/orders/1" className="hover:text-primary transition-colors">Order Tracking</Link></li>
              <li><Link href="#" className="hover:text-primary transition-colors">Returns & Exchanges</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-4">Stay in Touch</h3>
            <p className="text-sm mb-2">Get updates on new arrivals and special offers.</p>
            <form className="flex gap-2">
              <Input type="email" placeholder="Enter your email" className="bg-background" />
              <Button type="submit">Subscribe</Button>
            </form>
          </div>
        </div>

        <div className="mt-12 border-t border-muted pt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Tiny Sprouts Emporium. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
