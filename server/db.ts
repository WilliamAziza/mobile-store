import { eq, and, desc, like, between, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, categories, products, cartItems, orders, orderItems, Category, Product, CartItem, Order, OrderItem } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============= CATEGORY HELPERS =============

export async function getAllCategories(): Promise<Category[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function getCategoryById(id: number): Promise<Category | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return result[0];
}

export async function createCategory(data: { name: string; description?: string }): Promise<Category> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(categories).values(data);
  const id = result[0].insertId as number;
  const created = await getCategoryById(id);
  if (!created) throw new Error("Failed to create category");
  return created;
}

export async function updateCategory(id: number, data: { name?: string; description?: string }): Promise<Category> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(categories).set(data).where(eq(categories.id, id));
  const updated = await getCategoryById(id);
  if (!updated) throw new Error("Category not found");
  return updated;
}

export async function deleteCategory(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(categories).where(eq(categories.id, id));
}

// ============= PRODUCT HELPERS =============

export async function getAllProducts(filters?: { categoryId?: number; search?: string; minPrice?: number; maxPrice?: number }): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];

  const conditions = [];

  if (filters?.categoryId) {
    conditions.push(eq(products.categoryId, filters.categoryId));
  }
  if (filters?.search) {
    conditions.push(like(products.name, `%${filters.search}%`));
  }
  if (filters?.minPrice !== undefined) {
    conditions.push(gte(products.price, filters.minPrice));
  }
  if (filters?.maxPrice !== undefined) {
    conditions.push(lte(products.price, filters.maxPrice));
  }

  if (conditions.length > 0) {
    return db.select().from(products).where(and(...conditions)).orderBy(desc(products.createdAt));
  }

  return db.select().from(products).orderBy(desc(products.createdAt));
}

export async function getProductById(id: number): Promise<Product | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(data: { categoryId: number; name: string; description?: string; price: number; image?: string; stock: number }): Promise<Product> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(data);
  const id = result[0].insertId as number;
  const created = await getProductById(id);
  if (!created) throw new Error("Failed to create product");
  return created;
}

export async function updateProduct(id: number, data: Partial<{ categoryId: number; name: string; description: string; price: number; image: string; stock: number }>): Promise<Product> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(products).set(data).where(eq(products.id, id));
  const updated = await getProductById(id);
  if (!updated) throw new Error("Product not found");
  return updated;
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(products).where(eq(products.id, id));
}

// ============= CART HELPERS =============

export async function getCartItems(userId: number): Promise<(CartItem & { product: Product })[]> {
  const db = await getDb();
  if (!db) return [];
  const items = await db.select().from(cartItems).where(eq(cartItems.userId, userId));
  
  const itemsWithProducts = await Promise.all(
    items.map(async (item) => {
      const product = await getProductById(item.productId);
      return { ...item, product: product! };
    })
  );
  
  return itemsWithProducts.filter(item => item.product);
}

export async function addToCart(userId: number, productId: number, quantity: number = 1): Promise<CartItem> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Check if item already exists
  const existing = await db.select().from(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId))).limit(1);
  
  if (existing.length > 0) {
    // Update quantity
    const newQuantity = existing[0].quantity + quantity;
    await db.update(cartItems).set({ quantity: newQuantity }).where(eq(cartItems.id, existing[0].id));
    return { ...existing[0], quantity: newQuantity };
  }

  // Create new cart item
  const result = await db.insert(cartItems).values({ userId, productId, quantity });
  const id = result[0].insertId as number;
  const created = await db.select().from(cartItems).where(eq(cartItems.id, id)).limit(1);
  return created[0];
}

export async function updateCartItem(userId: number, productId: number, quantity: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  if (quantity <= 0) {
    await db.delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  } else {
    await db.update(cartItems).set({ quantity }).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
  }
}

export async function removeFromCart(userId: number, productId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(and(eq(cartItems.userId, userId), eq(cartItems.productId, productId)));
}

export async function clearCart(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}

// ============= ORDER HELPERS =============

export async function createOrder(data: { userId: number; orderNumber: string; totalAmount: number; customerName: string; customerEmail: string; customerPhone: string; shippingAddress: string; shippingCity?: string; shippingState?: string; shippingZip?: string }): Promise<Order> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(orders).values(data);
  const id = result[0].insertId as number;
  const created = await getOrderById(id);
  if (!created) throw new Error("Failed to create order");
  return created;
}

export async function getOrderById(id: number): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result[0];
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
  return result[0];
}

export async function getUserOrders(userId: number): Promise<Order[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
}

export async function getAllOrders(): Promise<Order[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function updateOrderStatus(orderId: number, status: "pending" | "paid" | "shipped" | "delivered" | "cancelled"): Promise<Order> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(orders).set({ status }).where(eq(orders.id, orderId));
  const updated = await getOrderById(orderId);
  if (!updated) throw new Error("Order not found");
  return updated;
}

export async function updateOrderPaymentReference(orderId: number, paymentReference: string): Promise<Order> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(orders).set({ paymentReference, status: "paid" }).where(eq(orders.id, orderId));
  const updated = await getOrderById(orderId);
  if (!updated) throw new Error("Order not found");
  return updated;
}

// ============= ORDER ITEM HELPERS =============

export async function createOrderItem(data: { orderId: number; productId: number; productName: string; productPrice: number; quantity: number; subtotal: number }): Promise<OrderItem> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(orderItems).values(data);
  const id = result[0].insertId as number;
  const created = await db.select().from(orderItems).where(eq(orderItems.id, id)).limit(1);
  return created[0];
}

export async function getOrderItems(orderId: number): Promise<OrderItem[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
}

export async function getOrderWithItems(orderId: number): Promise<{ order: Order; items: OrderItem[] } | undefined> {
  const order = await getOrderById(orderId);
  if (!order) return undefined;
  const items = await getOrderItems(orderId);
  return { order, items };
}
