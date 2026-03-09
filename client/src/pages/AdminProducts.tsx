import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, Trash2, Edit2, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function AdminProducts() {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    categoryId: "1",
    name: "",
    description: "",
    price: "",
    image: "",
    stock: "",
  });

  const productsQuery = trpc.products.list.useQuery({});
  const categoriesQuery = trpc.categories.list.useQuery();
  const createProductMutation = trpc.products.create.useMutation();
  const updateProductMutation = trpc.products.update.useMutation();
  const deleteProductMutation = trpc.products.delete.useMutation();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.price || !formData.stock) {
      toast.error("Please fill in all required fields");
      return;
    }

    const submitData = {
      categoryId: parseInt(formData.categoryId as string),
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      image: formData.image,
      stock: parseInt(formData.stock),
    };

    if (editingId) {
      updateProductMutation.mutate(
        { id: editingId, ...submitData },
        {
          onSuccess: () => {
            toast.success("Product updated successfully");
            setShowForm(false);
            setEditingId(null);
            setFormData({ categoryId: "1", name: "", description: "", price: "", image: "", stock: "" });
            productsQuery.refetch();
          },
          onError: (error) => {
            toast.error(error.message || "Failed to update product");
          },
        }
      );
    } else {
      createProductMutation.mutate(submitData, {
        onSuccess: () => {
          toast.success("Product created successfully");
          setShowForm(false);
          setFormData({ categoryId: "1", name: "", description: "", price: "", image: "", stock: "" });
          productsQuery.refetch();
        },
        onError: (error) => {
          toast.error(error.message || "Failed to create product");
        },
      });
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this product?")) {
      deleteProductMutation.mutate(
        { id },
        {
          onSuccess: () => {
            toast.success("Product deleted successfully");
            productsQuery.refetch();
          },
          onError: (error) => {
            toast.error(error.message || "Failed to delete product");
          },
        }
      );
    }
  };

  const handleEdit = (product: any) => {
    setFormData({
      categoryId: product.categoryId,
      name: product.name,
      description: product.description || "",
      price: (product.price / 100).toString(),
      image: product.image || "",
      stock: product.stock.toString(),
    });
    setEditingId(product.id);
    setShowForm(true);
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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Products Management</h1>
          <Button onClick={() => { setShowForm(!showForm); setEditingId(null); setFormData({ categoryId: "1", name: "", description: "", price: "", image: "", stock: "" }); }}>
            <Plus className="w-4 h-4 mr-2" />
            {showForm ? "Cancel" : "Add Product"}
          </Button>
        </div>

        {showForm && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>{editingId ? "Edit Product" : "Add New Product"}</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Category *</label>
                    <select
                      name="categoryId"
                      value={formData.categoryId}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-border rounded-md"
                    >
                      {categoriesQuery.data?.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Product Name *</label>
                    <Input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="iPhone 15"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Product description"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Price (₦) *</label>
                    <Input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      placeholder="50000"
                      step="0.01"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Stock *</label>
                    <Input
                      type="number"
                      name="stock"
                      value={formData.stock}
                      onChange={handleInputChange}
                      placeholder="10"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Image URL</label>
                    <Input
                      type="text"
                      name="image"
                      value={formData.image}
                      onChange={handleInputChange}
                      placeholder="https://..."
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={createProductMutation.isPending || updateProductMutation.isPending}>
                  {createProductMutation.isPending || updateProductMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    editingId ? "Update Product" : "Create Product"
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {productsQuery.isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : productsQuery.data && productsQuery.data.length > 0 ? (
          <div className="space-y-4">
            {productsQuery.data.map((product) => (
              <Card key={product.id}>
                <CardContent className="p-6">
                  <div className="flex gap-6">
                    {product.image && (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-24 h-24 object-cover rounded-md"
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold">{product.name}</h3>
                      <p className="text-foreground/70 text-sm mb-2">{product.description}</p>
                      <div className="flex gap-6 text-sm">
                        <div>
                          <span className="text-foreground/70">Price:</span>
                          <span className="font-semibold ml-2">₦{(product.price / 100).toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-foreground/70">Stock:</span>
                          <span className="font-semibold ml-2">{product.stock}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleEdit(product)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDelete(product.id)}
                        disabled={deleteProductMutation.isPending}
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-lg text-foreground/70">No products yet</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
