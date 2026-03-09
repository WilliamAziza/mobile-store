import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

// Define schema inline for seed script
const categories = { name: "categories" };
const products = { name: "products" };

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

async function seed() {
  const connection = await mysql.createConnection(DATABASE_URL);

  console.log("🌱 Seeding database with sample products...");

  // Seed categories
  const categoryData = [
    { name: "Smartphones", description: "Latest mobile phones" },
    { name: "Accessories", description: "Phone accessories and gadgets" },
  ];

  for (const cat of categoryData) {
    try {
      await connection.execute(
        "INSERT INTO categories (name, description) VALUES (?, ?)",
        [cat.name, cat.description]
      );
    } catch (error) {
      // Category might already exist, ignore
    }
  }

  // Get categories
  const [allCategories] = await connection.execute("SELECT * FROM categories");
  const smartphonesCat = allCategories.find((c) => c.name === "Smartphones");
  const accessoriesCat = allCategories.find((c) => c.name === "Accessories");

  // Seed products with images
  const productsData = [
    {
      categoryId: smartphonesCat?.id || 1,
      name: "iPhone 15 Pro",
      description: "Latest Apple iPhone with advanced camera system and A17 Pro chip",
      price: 150000 * 100, // Store in cents
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/iphone-15-pro_4cd19f77.jpg",
      stock: 15,
    },
    {
      categoryId: smartphonesCat?.id || 1,
      name: "Samsung Galaxy S24",
      description: "Powerful Android phone with AI features and excellent display",
      price: 120000 * 100,
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/samsung-s24_7c69181e.jpg",
      stock: 20,
    },
    {
      categoryId: smartphonesCat?.id || 1,
      name: "Google Pixel 8",
      description: "Google's flagship phone with exceptional computational photography",
      price: 110000 * 100,
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/pixel-8_93c233f3.jpg",
      stock: 12,
    },
    {
      categoryId: accessoriesCat?.id || 2,
      name: "Wireless Earbuds",
      description: "Premium noise-cancelling wireless earbuds with 24-hour battery",
      price: 25000 * 100,
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/wireless-earbuds_0c8699b0.jpg",
      stock: 50,
    },
    {
      categoryId: accessoriesCat?.id || 2,
      name: "USB-C Fast Charger",
      description: "65W USB-C fast charger compatible with all modern devices",
      price: 8000 * 100,
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/usb-c-charger_10a9fe23.jpg",
      stock: 100,
    },
    {
      categoryId: accessoriesCat?.id || 2,
      name: "Screen Protector",
      description: "Tempered glass screen protector with anti-glare coating",
      price: 3000 * 100,
      image: "https://d2xsxph8kpxj0f.cloudfront.net/310519663410115300/TwfVUKEXx4Pbgn23QNpSwm/screen-protector_cea7ee33.jpg",
      stock: 200,
    },
  ];

  for (const product of productsData) {
    try {
      await connection.execute(
        "INSERT INTO products (categoryId, name, description, price, image, stock) VALUES (?, ?, ?, ?, ?, ?)",
        [product.categoryId, product.name, product.description, product.price, product.image, product.stock]
      );
      console.log(`✅ Added product: ${product.name}`);
    } catch (error) {
      console.log(`⏭️  Product already exists: ${product.name}`);
    }
  }

  console.log("✨ Database seeding completed!");
  await connection.end();
}

seed().catch((error) => {
  console.error("❌ Seeding failed:", error);
  process.exit(1);
});
