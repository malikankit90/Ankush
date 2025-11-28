import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import { placeHolderImages } from "@/lib/placeholder-images";
import { products } from "@/lib/data";
import { PackageCheck, Package, Rocket, House } from "lucide-react";
import { cn } from "@/lib/utils";

const mockOrder = {
  id: "TSE12345",
  date: "2023-10-27",
  status: "Shipped",
  items: [
    { ...products[0], quantity: 1 },
    { ...products[2], quantity: 2 },
  ],
  total: 315.97,
  shippingAddress: {
    name: "Jane Doe",
    street: "123 Blossom Lane",
    city: "Springfield",
    zip: "12345",
    country: "USA",
  }
};

const statusSteps = [
  { name: "Processing", icon: Package },
  { name: "Shipped", icon: Rocket },
  { name: "Delivered", icon: House },
];

export default function OrderTrackingPage({ params }: { params: { id: string } }) {
  const order = mockOrder; // In a real app, fetch order by params.id
  const currentStatusIndex = statusSteps.findIndex(s => s.name === order.status);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">Order #{order.id}</h1>
      <p className="text-muted-foreground mb-6">Order placed on {new Date(order.date).toLocaleDateString()}</p>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Order Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative flex justify-between items-center">
            {statusSteps.map((step, index) => (
              <div key={step.name} className="z-10 flex flex-col items-center">
                <div className={cn(
                  "h-12 w-12 rounded-full flex items-center justify-center border-2",
                  index <= currentStatusIndex ? "bg-primary border-primary text-primary-foreground" : "bg-muted border-border text-muted-foreground"
                )}>
                  <step.icon className="h-6 w-6" />
                </div>
                <p className={cn("mt-2 text-sm font-medium", index <= currentStatusIndex ? "text-foreground" : "text-muted-foreground")}>{step.name}</p>
              </div>
            ))}
            <div className="absolute top-6 left-0 right-0 h-1 bg-border">
              <div className="h-1 bg-primary" style={{ width: `${(currentStatusIndex / (statusSteps.length - 1)) * 100}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Items in your order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.map(item => {
                const image = placeHolderImages.find(p => p.id === item.images[0].id);
                return (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative h-16 w-16 rounded-md overflow-hidden">
                      {image && <Image src={image.imageUrl} alt={item.name} fill className="object-cover" />}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p>{formatCurrency(item.price * item.quantity)}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="font-semibold">Shipping Address</h3>
              <address className="not-italic text-sm text-muted-foreground">
                {order.shippingAddress.name}<br />
                {order.shippingAddress.street}<br />
                {order.shippingAddress.city}, {order.shippingAddress.zip}<br />
                {order.shippingAddress.country}
              </address>
              <Separator />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>Free</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
