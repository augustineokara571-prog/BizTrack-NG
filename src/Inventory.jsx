
import { useState, useEffect } from 'react'
import {
    Search,
    Plus,
    Pencil,
    Trash2,
    Package,
    AlertTriangle,
    X,
} from 'lucide-react'
import { api } from './api'

export default function Inventory() {
    const [products, setProducts] = useState([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const [search, setSearch] = useState('')
    const [showForm, setShowForm] = useState(false)
    const [editingId, setEditingId] = useState(null)

    const emptyForm = {
        name: '',
        category: '',
        price: '',
        quantity: '',
    }

    const [form, setForm] = useState(emptyForm)

    // Load products from MySQL
    useEffect(() => {
        async function loadProducts() {
            try {
                const data = await api.getProducts()

                setProducts(
                    data.products.map((product) => ({
                        ...product,
                        price: Number(product.price),
                        quantity: Number(product.quantity),
                    }))
                )
            } catch (error) {
                setError(error.message)
            } finally {
                setLoading(false)
            }
        }

        loadProducts()
    }, [])

    const filteredProducts = products.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        (product.category || '').toLowerCase().includes(search.toLowerCase())
    )

    const lowStock = products.filter(
        (product) => product.quantity <= 5
    ).length

    const stockAlerts = products.filter(
        (product) => product.quantity <= 5
    )

    function openAddForm() {
        setError('')
        setEditingId(null)
        setForm(emptyForm)
        setShowForm(true)
    }

    function openEditForm(product) {
        setError('')
        setEditingId(product.id)

        setForm({
            name: product.name,
            category: product.category || '',
            price: String(product.price),
            quantity: String(product.quantity),
        })

        setShowForm(true)
    }

    // Add or update a product in MySQL
    async function handleSubmit(e) {
        e.preventDefault()
        setError('')

        const productData = {
            name: form.name.trim(),
            category: form.category.trim(),
            price: Number(form.price),
            quantity: Number(form.quantity),
        }

        if (
            !productData.name ||
            !productData.category ||
            form.price === '' ||
            form.quantity === '' ||
            !Number.isFinite(productData.price) ||
            !Number.isInteger(productData.quantity) ||
            productData.price < 0 ||
            productData.quantity < 0
        ) {
            setError('Please enter valid product information.')
            return
        }

        setSaving(true)

        try {
            if (editingId !== null) {
                await api.updateProduct(editingId, productData)

                setProducts((currentProducts) =>
                    currentProducts.map((product) =>
                        product.id === editingId
                            ? { ...product, ...productData }
                            : product
                    )
                )
            } else {
                const response = await api.addProduct(productData)

                setProducts((currentProducts) => [
                    {
                        id: response.id,
                        ...productData,
                    },
                    ...currentProducts,
                ])
            }

            setShowForm(false)
            setForm(emptyForm)
            setEditingId(null)
        } catch (error) {
            setError(error.message)
        } finally {
            setSaving(false)
        }
    }

    // Delete a product from MySQL
    async function deleteProduct(id) {
        if (!window.confirm('Are you sure you want to delete this product?')) {
            return
        }

        setError('')

        try {
            await api.deleteProduct(id)

            setProducts((currentProducts) =>
                currentProducts.filter((product) => product.id !== id)
            )
        } catch (error) {
            setError(error.message)
        }
    }

    return (
        <div className="min-h-screen bg-[#F5F7FA] p-5 md:p-8">

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Inventory
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage your products and stock levels.
                    </p>
                </div>

                <button
                    onClick={openAddForm}
                    className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                    <Plus size={18} />
                    Add Product
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            )}

            {/* Inventory Summary Cards */}
            <div className="mt-7 grid gap-5 sm:grid-cols-3">

                <div className="rounded-2xl bg-white p-5 shadow-sm">
                    <Package className="text-emerald-500" size={23} />
                    <p className="mt-4 text-sm text-slate-500">
                        Total Products
                    </p>
                    <h2 className="mt-1 text-2xl font-bold">
                        {products.length}
                    </h2>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm">
                    <Package className="text-blue-500" size={23} />
                    <p className="mt-4 text-sm text-slate-500">
                        Total Stock Units
                    </p>
                    <h2 className="mt-1 text-2xl font-bold">
                        {products.reduce(
                            (total, product) => total + product.quantity,
                            0
                        )}
                    </h2>
                </div>

                <div className="rounded-2xl bg-white p-5 shadow-sm">
                    <AlertTriangle className="text-amber-500" size={23} />
                    <p className="mt-4 text-sm text-slate-500">
                        Low Stock Products
                    </p>
                    <h2 className="mt-1 text-2xl font-bold">
                        {lowStock}
                    </h2>
                </div>

            </div>

            {/* Stock Alerts */}
            {stockAlerts.length > 0 && (
                <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">

                    <div className="mb-3 flex items-center gap-2">
                        <AlertTriangle className="text-amber-600" size={20} />
                        <h3 className="font-semibold text-amber-800">
                            Stock Alerts
                        </h3>
                    </div>

                    <div className="space-y-2">
                        {stockAlerts.map((product) => (
                            <div
                                key={product.id}
                                className="flex items-center justify-between rounded-lg bg-white p-3"
                            >
                                <span className="font-medium text-gray-700">
                                    {product.name}
                                </span>

                                <span className="text-sm font-semibold text-amber-700">
                                    {product.quantity === 0
                                        ? 'Out of Stock'
                                        : `${product.quantity} units left`}
                                </span>
                            </div>
                        ))}
                    </div>

                </div>
            )}

            {/* Products Table */}
            <div className="mt-7 rounded-2xl bg-white p-5 shadow-sm md:p-6">

                <div className="relative max-w-md">
                    <Search
                        className="absolute left-3 top-3 text-slate-400"
                        size={19}
                    />

                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search products or categories..."
                        className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                    />
                </div>

                <div className="mt-6 overflow-x-auto">
                    <table className="w-full min-w-[650px] text-left text-sm">

                        <thead>
                            <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                                <th className="pb-4">Product</th>
                                <th className="pb-4">Category</th>
                                <th className="pb-4">Price</th>
                                <th className="pb-4">Quantity</th>
                                <th className="pb-4">Status</th>
                                <th className="pb-4">Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="py-10 text-center text-slate-400">
                                        Loading products...
                                    </td>
                                </tr>
                            ) : (
                                <>
                                    {filteredProducts.map((product) => (
                                        <tr
                                            key={product.id}
                                            className="border-b border-slate-50 last:border-0"
                                        >
                                            <td className="py-5 font-semibold text-slate-800">
                                                {product.name}
                                            </td>

                                            <td className="py-5 text-slate-500">
                                                {product.category}
                                            </td>

                                            <td className="py-5 font-medium">
                                                ₦{Number(product.price).toLocaleString('en-NG')}
                                            </td>

                                            <td className="py-5">
                                                {product.quantity}
                                            </td>

                                            <td className="py-5">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                        product.quantity === 0
                                                            ? 'bg-red-50 text-red-700'
                                                            : product.quantity <= 5
                                                                ? 'bg-amber-50 text-amber-700'
                                                                : 'bg-emerald-50 text-emerald-700'
                                                    }`}
                                                >
                                                    {product.quantity === 0
                                                        ? 'Out of Stock'
                                                        : product.quantity <= 5
                                                            ? 'Low Stock'
                                                            : 'In Stock'}
                                                </span>
                                            </td>

                                            <td className="py-5">
                                                <div className="flex items-center gap-3">

                                                    <button
                                                        onClick={() => openEditForm(product)}
                                                        title="Edit product"
                                                        className="text-blue-600 hover:text-blue-800"
                                                    >
                                                        <Pencil size={18} />
                                                    </button>

                                                    <button
                                                        onClick={() => deleteProduct(product.id)}
                                                        title="Delete product"
                                                        className="text-red-500 hover:text-red-700"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>

                                                </div>
                                            </td>
                                        </tr>
                                    ))}

                                    {filteredProducts.length === 0 && (
                                        <tr>
                                            <td
                                                colSpan="6"
                                                className="py-10 text-center text-slate-400"
                                            >
                                                No products found.
                                            </td>
                                        </tr>
                                    )}
                                </>
                            )}
                        </tbody>

                    </table>
                </div>
            </div>

            {/* Add / Edit Product Form */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">

                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">

                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-900">
                                {editingId !== null
                                    ? 'Edit Product'
                                    : 'Add New Product'}
                            </h2>

                            <button
                                onClick={() => {
                                    setShowForm(false)
                                    setError('')
                                }}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X size={22} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Product Name
                                </label>

                                <input
                                    required
                                    value={form.name}
                                    onChange={(e) =>
                                        setForm({ ...form, name: e.target.value })
                                    }
                                    placeholder="e.g. Rice (50kg)"
                                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Category
                                </label>

                                <input
                                    required
                                    value={form.category}
                                    onChange={(e) =>
                                        setForm({ ...form, category: e.target.value })
                                    }
                                    placeholder="e.g. Groceries"
                                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">

                                <div>
                                    <label className="mb-2 block text-sm font-medium">
                                        Price (₦)
                                    </label>

                                    <input
                                        required
                                        min="0"
                                        type="number"
                                        value={form.price}
                                        onChange={(e) =>
                                            setForm({ ...form, price: e.target.value })
                                        }
                                        placeholder="85000"
                                        className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium">
                                        Quantity
                                    </label>

                                    <input
                                        required
                                        min="0"
                                        step="1"
                                        type="number"
                                        value={form.quantity}
                                        onChange={(e) =>
                                            setForm({ ...form, quantity: e.target.value })
                                        }
                                        placeholder="15"
                                        className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-emerald-500"
                                    />
                                </div>

                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                className="w-full rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {saving
                                    ? 'Saving...'
                                    : editingId !== null
                                        ? 'Save Changes'
                                        : 'Add Product'}
                            </button>

                        </form>
                    </div>
                </div>
            )}

        </div>
    )
}
