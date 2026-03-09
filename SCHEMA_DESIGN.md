# E-Commerce Database Schema Design

## Tables Overview

### 1. Categories
Store product categories for organization and filtering.

| Field | Type | Notes |
|-------|------|-------|
| id | int | Primary key, auto-increment |
| name | varchar(255) | Category name (e.g., "Electronics", "Clothing") |
| description | text | Optional category description |
| createdAt | timestamp | Auto-set on creation |
| updatedAt | timestamp | Auto-update on modification |

### 2. Products
Store product information with pricing and inventory.

| Field | Type | Notes |
|-------|------|-------|
| id | int | Primary key, auto-increment |
| categoryId | int | Foreign key to categories |
| name | varchar(255) | Product name |
| description | text | Detailed product description |
| price | decimal(10,2) | Product price |
| image | varchar(500) | Image URL (stored in S3) |
| stock | int | Available quantity |
| createdAt | timestamp | Auto-set on creation |
| updatedAt | timestamp | Auto-update on modification |

### 3. Cart Items
Store user's shopping cart items (temporary storage).

| Field | Type | Notes |
|-------|------|-------|
| id | int | Primary key, auto-increment |
| userId | int | Foreign key to users |
| productId | int | Foreign key to products |
| quantity | int | Number of items in cart |
| createdAt | timestamp | Auto-set on creation |
| updatedAt | timestamp | Auto-update on modification |

### 4. Orders
Store order information for tracking and history.

| Field | Type | Notes |
|-------|------|-------|
| id | int | Primary key, auto-increment |
| userId | int | Foreign key to users |
| orderNumber | varchar(50) | Unique order reference (e.g., ORD-20260308-001) |
| status | enum | pending, paid, shipped, delivered, cancelled |
| totalAmount | decimal(10,2) | Total order amount |
| paymentMethod | varchar(50) | e.g., "paystack" |
| paymentReference | varchar(100) | Paystack reference for verification |
| customerName | varchar(255) | Customer's full name |
| customerEmail | varchar(320) | Customer's email |
| customerPhone | varchar(20) | Customer's phone number |
| shippingAddress | text | Full shipping address |
| shippingCity | varchar(100) | City for shipping |
| shippingState | varchar(100) | State/Province for shipping |
| shippingZip | varchar(20) | Postal code for shipping |
| createdAt | timestamp | Auto-set on creation |
| updatedAt | timestamp | Auto-update on modification |

### 5. Order Items
Store individual items within an order.

| Field | Type | Notes |
|-------|------|-------|
| id | int | Primary key, auto-increment |
| orderId | int | Foreign key to orders |
| productId | int | Foreign key to products |
| productName | varchar(255) | Product name at time of order |
| productPrice | decimal(10,2) | Price at time of order |
| quantity | int | Quantity ordered |
| subtotal | decimal(10,2) | quantity × productPrice |
| createdAt | timestamp | Auto-set on creation |

## Key Design Decisions

**Cart Storage:** Cart items are stored in the database per user, allowing persistence across sessions. Alternatively, could use browser localStorage for anonymous users.

**Order Status Tracking:** Orders track status from pending through delivery, enabling order tracking for customers and management for admins.

**Price Snapshots:** OrderItems stores the price at time of purchase, preserving historical accuracy even if product prices change.

**Payment Reference:** Paystack reference stored for verification and reconciliation.

**User Roles:** Existing users table has a `role` field (admin/user) for access control.

