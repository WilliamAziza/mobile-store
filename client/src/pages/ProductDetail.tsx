import { useState } from "react";
import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, ShoppingCart, ArrowLeft, Minus, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const [quantity, setQuantity] = useState(1);

  const productQuery = trpc.products.get.useQuery({ id: parseInt(id!) });
  const addToCartMutation = trpc.cart.add.useMutation();

  const handleAddToCart = () => {
    addToCartMutation.mutate(
      { productId: parseInt(id!), quantity },
      {
        onSuccess: () => {
          toast.success(`Added ${quantity} item(s) to cart!`);
          setQuantity(1);
        },
        onError: (error) => {
          toast.error(error.message || "Failed to add to cart");
        },
      }
    );
  };

  if (productQuery.isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!productQuery.data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p className="text-lg mb-4">Product not found</p>
        <Link href="/products">
          <a>
            <Button>Back to Products</Button>
          </a>
        </Link>
      </div>
    );
  }

  const product = productQuery.data;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/products">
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

      <div className="max-w-4xl mx-auto px-4 py-12">
        <Link href="/products">
          <a className="flex items-center gap-2 text-primary hover:underline mb-8">
            <ArrowLeft className="w-4 h-4" />
            Back to Products
          </a>
        </Link>

        <Card>
          <CardContent className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Product Image */}
              <div>
                {product.image && (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-96 object-cover rounded-lg"
                  />
                )}
              </div>

              {/* Product Details */}
              <div>
                <h1 className="text-3xl font-bold mb-4">{product.name}</h1>

                <div className="mb-6">
                  <p className="text-4xl font-bold text-primary">
                    ₦{(product.price / 100).toFixed(2)}
                  </p>
                </div>

                <div className="mb-6">
                  <p className="text-foreground/70 text-lg">{product.description}</p>
                </div>

                <div className="mb-6">
                  <p className={`text-lg font-semibold ${product.stock > 0 ? "text-green-600" : "text-red-600"}`}>
                    {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
                  </p>
                </div>

                {/* Quantity Selector */}
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-2">Quantity</label>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <Input
                      type="number"
                      min="1"
                      max={product.stock}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.min(product.stock, Math.max(1, parseInt(e.target.value) || 1)))}
                      className="w-20 text-center"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      disabled={quantity >= product.stock}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Add to Cart Button */}
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleAddToCart}
                  disabled={product.stock === 0 || addToCartMutation.isPending}
                >
                  {addToCartMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Add to Cart
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
