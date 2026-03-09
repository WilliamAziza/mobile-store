import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";
import { initializePaystackPayment, verifyPaystackPayment, generateOrderReference, formatAmountToKobo } from "./paystack";
import { TRPCError } from "@trpc/server";

// ============= ADMIN PROCEDURE =============
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============= CATEGORIES =============
  categories: router({
    list: publicProcedure.query(async () => {
      return db.getAllCategories();
    }),

    get: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getCategoryById(input.id);
    }),

    create: adminProcedure.input(z.object({ name: z.string(), description: z.string().optional() })).mutation(async ({ input }) => {
      return db.createCategory(input);
    }),

    update: adminProcedure.input(z.object({ id: z.number(), name: z.string().optional(), description: z.string().optional() })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateCategory(id, data);
    }),

    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteCategory(input.id);
      return { success: true };
    }),
  }),

  // ============= PRODUCTS =============
  products: router({
    list: publicProcedure
      .input(
        z.object({
          categoryId: z.number().optional(),
          search: z.string().optional(),
          minPrice: z.number().optional(),
          maxPrice: z.number().optional(),
        })
      )
      .query(async ({ input }) => {
        return db.getAllProducts(input);
      }),

    get: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getProductById(input.id);
    }),

    create: adminProcedure
      .input(
        z.object({
          categoryId: z.number(),
          name: z.string(),
          description: z.string().optional(),
          price: z.number().positive(),
          image: z.string().optional(),
          stock: z.number().nonnegative(),
        })
      )
      .mutation(async ({ input }) => {
        // Convert price to cents
        const priceInCents = Math.round(input.price * 100);
        return db.createProduct({ ...input, price: priceInCents });
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          categoryId: z.number().optional(),
          name: z.string().optional(),
          description: z.string().optional(),
          price: z.number().positive().optional(),
          image: z.string().optional(),
          stock: z.number().nonnegative().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { id, price, ...data } = input;
        const updateData: Record<string, unknown> = data;
        if (price !== undefined) {
          updateData.price = Math.round(price * 100);
        }
        return db.updateProduct(id, updateData as any);
      }),

    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProduct(input.id);
      return { success: true };
    }),
  }),

  // ============= CART =============
  cart: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const items = await db.getCartItems(ctx.user.id);
      const total = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
      return {
        items: items.map(item => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          product: {
            id: item.product.id,
            name: item.product.name,
            price: item.product.price / 100, // Convert back to decimal
            image: item.product.image,
            stock: item.product.stock,
          },
        })),
        total: total / 100, // Convert back to decimal
      };
    }),

    add: protectedProcedure
      .input(z.object({ productId: z.number(), quantity: z.number().positive().default(1) }))
      .mutation(async ({ ctx, input }) => {
        await db.addToCart(ctx.user.id, input.productId, input.quantity);
        return { success: true };
      }),

    update: protectedProcedure
      .input(z.object({ productId: z.number(), quantity: z.number().nonnegative() }))
      .mutation(async ({ ctx, input }) => {
        await db.updateCartItem(ctx.user.id, input.productId, input.quantity);
        return { success: true };
      }),

    remove: protectedProcedure.input(z.object({ productId: z.number() })).mutation(async ({ ctx, input }) => {
      await db.removeFromCart(ctx.user.id, input.productId);
      return { success: true };
    }),

    clear: protectedProcedure.mutation(async ({ ctx }) => {
      await db.clearCart(ctx.user.id);
      return { success: true };
    }),
  }),

  // ============= ORDERS =============
  orders: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const orders = await db.getUserOrders(ctx.user.id);
      return orders.map(order => ({
        ...order,
        totalAmount: order.totalAmount / 100, // Convert back to decimal
      }));
    }),

    listAll: adminProcedure.query(async () => {
      const orders = await db.getAllOrders();
      return orders.map(order => ({
        ...order,
        totalAmount: order.totalAmount / 100, // Convert back to decimal
      }));
    }),

    get: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ ctx, input }) => {
      const orderWithItems = await db.getOrderWithItems(input.id);
      if (!orderWithItems) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
      }

      // Check authorization
      if (ctx.user.role !== "admin" && orderWithItems.order.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Not authorized to view this order" });
      }

      return {
        ...orderWithItems.order,
        totalAmount: orderWithItems.order.totalAmount / 100,
        items: orderWithItems.items.map(item => ({
          ...item,
          productPrice: item.productPrice / 100,
          subtotal: item.subtotal / 100,
        })),
      };
    }),

    create: protectedProcedure
      .input(
        z.object({
          customerName: z.string(),
          customerEmail: z.string().email(),
          customerPhone: z.string(),
          shippingAddress: z.string(),
          shippingCity: z.string().optional(),
          shippingState: z.string().optional(),
          shippingZip: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Get cart items
        const cartItems = await db.getCartItems(ctx.user.id);
        if (cartItems.length === 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cart is empty" });
        }

        // Calculate total
        let totalAmount = 0;
        for (const item of cartItems) {
          totalAmount += item.product.price * item.quantity;
        }

        // Create order
        const orderNumber = generateOrderReference();
        const order = await db.createOrder({
          userId: ctx.user.id,
          orderNumber,
          totalAmount,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          shippingAddress: input.shippingAddress,
          shippingCity: input.shippingCity,
          shippingState: input.shippingState,
          shippingZip: input.shippingZip,
        });

        // Create order items
        for (const cartItem of cartItems) {
          const subtotal = cartItem.product.price * cartItem.quantity;
          await db.createOrderItem({
            orderId: order.id,
            productId: cartItem.productId,
            productName: cartItem.product.name,
            productPrice: cartItem.product.price,
            quantity: cartItem.quantity,
            subtotal,
          });
        }

        // Clear cart
        await db.clearCart(ctx.user.id);

        return {
          ...order,
          totalAmount: order.totalAmount / 100,
        };
      }),

    updateStatus: adminProcedure
      .input(z.object({ id: z.number(), status: z.enum(["pending", "paid", "shipped", "delivered", "cancelled"]) }))
      .mutation(async ({ input }) => {
        const updated = await db.updateOrderStatus(input.id, input.status);
        return {
          ...updated,
          totalAmount: updated.totalAmount / 100,
        };
      }),
  }),

  // ============= PAYMENT =============
  payment: router({
    initializePaystack: protectedProcedure
      .input(z.object({ orderId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const orderWithItems = await db.getOrderWithItems(input.orderId);
        if (!orderWithItems) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
        }

        // Verify user owns this order
        if (orderWithItems.order.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Not authorized to pay for this order" });
        }

        // Initialize Paystack payment
        const response = await initializePaystackPayment(
          orderWithItems.order.customerEmail,
          formatAmountToKobo(orderWithItems.order.totalAmount),
          orderWithItems.order.orderNumber,
          {
            orderId: input.orderId,
            userId: ctx.user.id,
            orderNumber: orderWithItems.order.orderNumber,
          }
        );

        if (!response.data) {
          throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to initialize payment" });
        }

        return {
          authorizationUrl: response.data.authorization_url,
          accessCode: response.data.access_code,
          reference: response.data.reference,
        };
      }),

    verifyPaystack: protectedProcedure
      .input(z.object({ reference: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const response = await verifyPaystackPayment(input.reference);

        if (!response.data || response.data.status !== "success") {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Payment verification failed" });
        }

        // Find order by reference
        const order = await db.getOrderByNumber(input.reference);
        if (!order) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
        }

        // Verify user owns this order
        if (order.userId !== ctx.user.id) {
          throw new TRPCError({ code: "FORBIDDEN", message: "Not authorized" });
        }

        // Update order with payment reference
        const updated = await db.updateOrderPaymentReference(order.id, input.reference);

        return {
          success: true,
          order: {
            ...updated,
            totalAmount: updated.totalAmount / 100,
          },
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
