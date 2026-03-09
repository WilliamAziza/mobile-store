import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ShoppingCart, Package, Truck, Shield } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user } = useAuth();
  const [featuredProducts, setFeaturedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const productsQuery = trpc.products.list.useQuery({ });

  useEffect(() => {
    if (productsQuery.data) {
      setFeaturedProducts(productsQuery.data.slice(0, 6));
      setLoading(false);
    }
  }, [productsQuery.data]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header Navigation */}
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/">
            <a className="text-2xl font-bold text-primary">MobileStore</a>
          </Link>
          <div className="flex gap-4 items-center">
            <Link href="/products">
              <a className="text-foreground hover:text-primary transition">Products</a>
            </Link>
            <Link href="/cart">
              <a className="text-foreground hover:text-primary transition">
                <ShoppingCart className="w-5 h-5" />
              </a>
            </Link>
            {user ? (
              <>
                <Link href="/orders">
                  <a className="text-foreground hover:text-primary transition">Orders</a>
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin">
                    <a className="text-foreground hover:text-primary transition">Admin</a>
                  </Link>
                )}
              </>
            ) : (
              <a href={getLoginUrl()} className="text-foreground hover:text-primary transition">
                Login
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/10 to-primary/5 py-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-5xl font-bold mb-4">Welcome to MobileStore</h1>
          <p className="text-xl text-foreground/70 mb-8">Discover the latest mobile devices and accessories at the best prices</p>
          <Link href="/products">
            <a>
              <Button size="lg">Shop Now</Button>
            </a>
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="font-semibold mb-2">Easy Shopping</h3>
              <p className="text-foreground/70">Simple and intuitive shopping experience</p>
            </div>
            <div className="text-center">
              <Package className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="font-semibold mb-2">Secure Checkout</h3>
              <p className="text-foreground/70">Safe payments with Paystack integration</p>
            </div>
            <div className="text-center">
              <Truck className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="font-semibold mb-2">Fast Delivery</h3>
              <p className="text-foreground/70">Quick shipping to your location</p>
            </div>
            <div className="text-center">
              <Shield className="w-12 h-12 mx-auto mb-4 text-primary" />
              <h3 className="font-semibold mb-2">Secure & Reliable</h3>
              <p className="text-foreground/70">Your data is protected and safe</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-12">Featured Products</h2>
          {loading ? (
            <div className="flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredProducts.map((product) => (
                <Card key={product.id} className="hover:shadow-lg transition">
                  <CardHeader>
                    {product.image && (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-48 object-cover rounded-md mb-4"
                      />
                    )}
                    <CardTitle>{product.name}</CardTitle>
                    <CardDescription className="text-lg font-semibold text-primary">
                      ₦{(product.price / 100).toFixed(2)}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-foreground/70 mb-4 line-clamp-2">{product.description}</p>
                    <Link href={`/products/${product.id}`}>
                      <a>
                        <Button className="w-full">View Details</Button>
                      </a>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <div className="text-center mt-12">
            <Link href="/products">
              <a>
                <Button variant="outline" size="lg">View All Products</Button>
              </a>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-foreground text-background py-12 mt-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p>&copy; 2026 MobileStore. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
