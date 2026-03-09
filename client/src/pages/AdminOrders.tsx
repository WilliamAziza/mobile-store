import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminOrders() {
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const ordersQuery = trpc.orders.listAll.useQuery();
  const updateStatusMutation = trpc.orders.updateStatus.useMutation();

  const handleStatusChange = (orderId: number, newStatus: "pending" | "paid" | "shipped" | "delivered" | "cancelled") => {
    updateStatusMutation.mutate(
      { id: orderId, status: newStatus },
      {
        onSuccess: () => {
          toast.success("Order status updated");
          ordersQuery.refetch();
        },
        onError: (error) => {
          toast.error(error.message || "Failed to update order status");
        },
      }
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800";
      case "shipped":
        return "bg-blue-100 text-blue-800";
      case "delivered":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-yellow-100 text-yellow-800";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <nav className="border-b border-border bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/admin">
            <a className="flex items-center gap-2 text-2xl font-bold text-primary">
              <ArrowLeft className="w-5 h-5" />
              Admin
            </a>
          </Link>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-8">Orders Management</h1>

        {ordersQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : ordersQuery.data && ordersQuery.data.length > 0 ? (
          <div className="space-y-4">
            {ordersQuery.data.map((order) => (
              <Card key={order.id}>
                <CardContent className="p-6">
                  <button
                    onClick={() => setExpandedOrderId(expandedOrderId === order.id ? null : order.id)}
                    className="w-full text-left"
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex-1">
                        <div className="flex items-center gap-4">
                          <div>
                            <p className="font-semibold">{order.orderNumber}</p>
                            <p className="text-sm text-foreground/70">{order.customerName}</p>
                          </div>
                          <div>
                            <p className="text-sm text-foreground/70">Date</p>
                            <p className="font-semibold">{new Date(order.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-sm text-foreground/70">Total</p>
                            <p className="font-semibold">₦{(order.totalAmount / 100).toFixed(2)}</p>
                          </div>
                          <div>
                            <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(order.status)}`}>
                              {order.status}
                            </span>
                          </div>
                        </div>
                      </div>
                      {expandedOrderId === order.id ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </div>
                  </button>

                  {expandedOrderId === order.id && (
                    <div className="mt-6 pt-6 border-t border-border space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-foreground/70">Email</p>
                          <p className="font-semibold">{order.customerEmail}</p>
                        </div>
                        <div>
                          <p className="text-sm text-foreground/70">Phone</p>
                          <p className="font-semibold">{order.customerPhone}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-foreground/70">Shipping Address</p>
                        <p className="font-semibold">{order.shippingAddress}</p>
                        {order.shippingCity && <p className="text-sm">{order.shippingCity}, {order.shippingState} {order.shippingZip}</p>}
                      </div>

                      <div>
                        <p className="text-sm text-foreground/70 mb-2">Items in this order</p>
                        <p className="text-sm text-foreground/70">Click on order number to view full details</p>
                      </div>

                      <div>
                        <p className="text-sm text-foreground/70 mb-2">Update Status</p>
                        <div className="flex gap-2 flex-wrap">
                          {["pending", "paid", "shipped", "delivered", "cancelled"].map((status) => (
                            <Button
                              key={status}
                              variant={order.status === status ? "default" : "outline"}
                              size="sm"
                              onClick={() => handleStatusChange(order.id, status as any)}
                              disabled={updateStatusMutation.isPending}
                              className="capitalize"
                            >
                              {status}
                            </Button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-lg text-foreground/70">No orders yet</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
