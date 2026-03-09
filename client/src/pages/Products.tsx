import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, ShoppingCart, ArrowLeft } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function Products() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [minPrice, setMinPrice] = useState<number | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();

  const productsQuery = trpc.products.list.useQuery({ search, categoryId: selectedCategory, minPrice, maxPrice });
  const categoriesQuery = trpc.categories.list.useQuery();
  const addToCartMutation = trpc.cart.add.useMutation();

  const handleAddToCart = (productId: number) => {
    addToCartMutation.mutate(
      { productId, quantity: 1 },
      {
        onSuccess: () => {
          toast.success("Added to cart!");
        },
        onError: (error) => {
          toast.error(error.message || "Failed to add to cart");
        },
      }
    );
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/">
            <a className="flex items-center gap-2 text-2xl font-bold text-primary">
              <ArrowLeft className="w-5 h-5" />
              MobileStore
            </a>
          </Link>
          <Link href="/cart">
            <a className="text-foreground hover:text-primary transition">
              <ShoppingCart className="w-5 h-5" />
            </a>
          </Link>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">All Products</h1>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-lg border border-border">
              <h3 className="font-semibold mb-4">Filters</h3>

              {/* Search */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Search</label>
                <Input
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {/* Categories */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Category</label>
                <select
                  value={selectedCategory || ""}
                  onChange={(e) => setSelectedCategory(e.target.value ? parseInt(e.target.value) : undefined)}
                  className="w-full px-3 py-2 border border-border rounded-md"
                >
                  <option value="">All Categories</option>
                  {categoriesQuery.data?.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Min Price</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={minPrice || ""}
                  onChange={(e) => setMinPrice(e.target.value ? parseFloat(e.target.value) : undefined)}
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium mb-2">Max Price</label>
                <Input
                  type="number"
                  placeholder="999999"
                  value={maxPrice || ""}
                  onChange={(e) => setMaxPrice(e.target.value ? parseFloat(e.target.value) : undefined)}
                />
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory(undefined);
                  setMinPrice(undefined);
                  setMaxPrice(undefined);
                }}
              >
                Clear Filters
              </Button>
            </div>
          </div>

          {/* Products Grid */}
          <div className="lg:col-span-3">
            {productsQuery.isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : productsQuery.data && productsQuery.data.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {productsQuery.data.map((product) => (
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
                      <p className="text-foreground/70 mb-4 line-clamp-3">{product.description}</p>
                      <div className="flex gap-2">
                        <Link href={`/products/${product.id}`}>
                          <a className="flex-1">
                            <Button variant="outline" className="w-full">
                              View Details
                            </Button>
                          </a>
                        </Link>
                        <Button
                          onClick={() => handleAddToCart(product.id)}
                          disabled={addToCartMutation.isPending}
                        >
                          {addToCartMutation.isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <ShoppingCart className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-foreground/70">No products found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
