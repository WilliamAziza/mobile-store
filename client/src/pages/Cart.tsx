import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, Trash2, ArrowLeft, ShoppingCart as CartIcon } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";

export default function Cart() {
  const { user } = useAuth();
  const cartQuery = trpc.cart.get.useQuery();
  const updateCartMutation = trpc.cart.update.useMutation();
  const removeFromCartMutation = trpc.cart.remove.useMutation();
  const clearCartMutation = trpc.cart.clear.useMutation();

  const handleUpdateQuantity = (productId: number, quantity: number) => {
    updateCartMutation.mutate(
      { productId, quantity },
      {
        onSuccess: () => {
          cartQuery.refetch();
        },
        onError: (error) => {
          toast.error(error.message || "Failed to update cart");
        },
      }
    );
  };

  const handleRemoveItem = (productId: number) => {
    removeFromCartMutation.mutate(
      { productId },
      {
        onSuccess: () => {
          toast.success("Item removed from cart");
          cartQuery.refetch();
        },
        onError: (error) => {
          toast.error(error.message || "Failed to remove item");
        },
      }
    );
  };

  const handleClearCart = () => {
    if (confirm("Are you sure you want to clear your cart?")) {
      clearCartMutation.mutate(undefined, {
        onSuccess: () => {
          toast.success("Cart cleared");
          cartQuery.refetch();
        },
        onError: (error) => {
          toast.error(error.message || "Failed to clear cart");
        },
      });
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="border-b border-border bg-white sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <Link href="/">
              <a className="text-2xl font-bold text-primary">MobileStore</a>
            </Link>
          </div>
        </nav>
        <div className="max-w-7xl mx-auto px-4 py-12 text-center">
          <p className="text-lg mb-4">Please log in to view your cart</p>
          <a href={getLoginUrl()}>
            <Button>Login</Button>
          </a>
        </div>
      </div>
    );
  }

  if (cartQuery.isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  const cart = cartQuery.data;
  const isEmpty = !cart || cart.items.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/">
            <a className="flex items-center gap-2 text-2xl font-bold text-primary">
              <ArrowLeft className="w-5 h-5" />
              MobileStore
            </a>
          </Link>
          <CartIcon className="w-5 h-5" />
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>

        {isEmpty ? (
          <Card>
            <CardContent className="p-12 text-center">
              <CartIcon className="w-16 h-16 mx-auto mb-4 text-foreground/30" />
              <p className="text-lg text-foreground/70 mb-6">Your cart is empty</p>
              <Link href="/products">
                <a>
                  <Button className="w-full">Continue Shopping</Button>
                </a>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <div className="space-y-4">
                {cart.items.map((item) => (
                  <Card key={item.productId}>
                    <CardContent className="p-6">
                      <div className="flex gap-6">
                        {item.product.image && (
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            className="w-24 h-24 object-cover rounded-md"
                          />
                        )}
                        <div className="flex-1">
                          <Link href={`/products/${item.productId}`}>
                            <a className="text-lg font-semibold hover:text-primary">
                              {item.product.name}
                            </a>
                          </Link>
                          <p className="text-primary font-bold">
                            ₦{(item.product.price / 100).toFixed(2)}
                          </p>
                          <div className="flex items-center gap-2 mt-4">
                            <Input
                              type="number"
                              min="1"
                              max={item.product.stock}
                              value={item.quantity}
                              onChange={(e) =>
                                handleUpdateQuantity(
                                  item.productId,
                                  Math.min(item.product.stock, Math.max(1, parseInt(e.target.value) || 1))
                                )
                              }
                              className="w-20"
                            />
                            <span className="text-foreground/70">
                              Subtotal: ₦{((item.product.price * item.quantity) / 100).toFixed(2)}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveItem(item.productId)}
                          disabled={removeFromCartMutation.isPending}
                        >
                          <Trash2 className="w-5 h-5 text-red-600" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold">₦{(cart.total / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span className="font-semibold">₦0.00</span>
                  </div>
                  <div className="border-t border-border pt-4 flex justify-between">
                    <span className="font-bold">Total</span>
                    <span className="font-bold text-lg">₦{(cart.total / 100).toFixed(2)}</span>
                  </div>

                  <Link href="/checkout">
                    <a>
                      <Button className="w-full" size="lg">
                        Proceed to Checkout
                      </Button>
                    </a>
                  </Link>

                  <Link href="/products">
                    <a>
                      <Button variant="outline" className="w-full">
                        Continue Shopping
                      </Button>
                    </a>
                  </Link>

                  <Button
                    variant="ghost"
                    className="w-full text-red-600"
                    onClick={handleClearCart}
                    disabled={clearCartMutation.isPending}
                  >
                    Clear Cart
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
