import { useEffect, useState } from "react";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function OrderConfirmation() {
  const { orderId } = useParams<{ orderId: string }>();
  const [, setLocation] = useLocation();
  const [paymentStatus, setPaymentStatus] = useState<"pending" | "processing" | "success" | "error">("pending");

  const orderQuery = trpc.orders.get.useQuery({ id: parseInt(orderId!) });
  const initializePaymentMutation = trpc.payment.initializePaystack.useMutation();
  const verifyPaymentMutation = trpc.payment.verifyPaystack.useMutation();

  useEffect(() => {
    // Check if returning from Paystack
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference");

    if (reference) {
      setPaymentStatus("processing");
      verifyPaymentMutation.mutate(
        { reference },
        {
          onSuccess: () => {
            setPaymentStatus("success");
            toast.success("Payment verified successfully!");
            // Refresh order data
            orderQuery.refetch();
          },
          onError: (error) => {
            setPaymentStatus("error");
            toast.error(error.message || "Payment verification failed");
          },
        }
      );
    }
  }, []);

  const handlePayWithPaystack = () => {
    setPaymentStatus("processing");
    initializePaymentMutation.mutate(
      { orderId: parseInt(orderId!) },
      {
        onSuccess: (response) => {
          window.location.href = response.authorizationUrl;
        },
        onError: (error) => {
          setPaymentStatus("error");
          toast.error(error.message || "Failed to initialize payment");
        },
      }
    );
  };

  if (orderQuery.isLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  if (!orderQuery.data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <p className="text-lg mb-4">Order not found</p>
        <Button onClick={() => setLocation("/orders")}>View My Orders</Button>
      </div>
    );
  }

  const order = orderQuery.data;
  const isPaid = order.status === "paid";

  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-primary">MobileStore</h1>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          {isPaid ? (
            <>
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-600" />
              <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
              <p className="text-foreground/70">Your order has been successfully placed and paid.</p>
            </>
          ) : paymentStatus === "success" ? (
            <>
              <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-600" />
              <h1 className="text-3xl font-bold mb-2">Payment Successful!</h1>
              <p className="text-foreground/70">Your payment has been verified.</p>
            </>
          ) : paymentStatus === "error" ? (
            <>
              <AlertCircle className="w-16 h-16 mx-auto mb-4 text-red-600" />
              <h1 className="text-3xl font-bold mb-2">Payment Failed</h1>
              <p className="text-foreground/70">There was an issue processing your payment. Please try again.</p>
            </>
          ) : (
            <>
              <AlertCircle className="w-16 h-16 mx-auto mb-4 text-yellow-600" />
              <h1 className="text-3xl font-bold mb-2">Order Pending Payment</h1>
              <p className="text-foreground/70">Your order has been created. Please proceed with payment.</p>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Details */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Order Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-foreground/70">Order Number</p>
                    <p className="font-semibold">{order.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-foreground/70">Order Date</p>
                    <p className="font-semibold">{new Date(order.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-foreground/70">Status</p>
                    <p className={`font-semibold capitalize ${order.status === "paid" ? "text-green-600" : "text-yellow-600"}`}>
                      {order.status}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-foreground/70">Total Amount</p>
                    <p className="font-semibold text-lg">₦{(order.totalAmount / 100).toFixed(2)}</p>
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <h3 className="font-semibold mb-4">Shipping Information</h3>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Name:</span> {order.customerName}</p>
                    <p><span className="font-medium">Email:</span> {order.customerEmail}</p>
                    <p><span className="font-medium">Phone:</span> {order.customerPhone}</p>
                    <p><span className="font-medium">Address:</span> {order.shippingAddress}</p>
                    {order.shippingCity && <p><span className="font-medium">City:</span> {order.shippingCity}</p>}
                    {order.shippingState && <p><span className="font-medium">State:</span> {order.shippingState}</p>}
                    {order.shippingZip && <p><span className="font-medium">Postal Code:</span> {order.shippingZip}</p>}
                  </div>
                </div>

                <div className="border-t border-border pt-6">
                  <h3 className="font-semibold mb-4">Order Items</h3>
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <div>
                          <p className="font-medium">{item.productName}</p>
                          <p className="text-foreground/70">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-semibold">₦{(item.subtotal / 100).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Payment Section */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Payment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-foreground/70 mb-2">Amount Due</p>
                  <p className="text-3xl font-bold text-primary">₦{(order.totalAmount / 100).toFixed(2)}</p>
                </div>

                {!isPaid && paymentStatus !== "success" ? (
                  <>
                    <Button
                      size="lg"
                      className="w-full"
                      onClick={handlePayWithPaystack}
                      disabled={paymentStatus === "processing" || initializePaymentMutation.isPending}
                    >
                      {paymentStatus === "processing" ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        "Pay with Paystack"
                      )}
                    </Button>
                    <p className="text-xs text-foreground/70 text-center">
                      You will be redirected to Paystack to complete your payment securely.
                    </p>
                  </>
                ) : (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-600" />
                    <p className="font-semibold text-green-900">Payment Confirmed</p>
                  </div>
                )}

                <Button variant="outline" className="w-full" onClick={() => setLocation("/orders")}>
                  View All Orders
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
