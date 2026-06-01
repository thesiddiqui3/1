import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { productApi } from "../services/api";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import styles from "./PageStyles.module.css";

const INITIAL_FORM = { name: "", sku: "", price: "", quantity: "", description: "" };

function ProductForm({ initial, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial || INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.sku.trim()) e.sku = "SKU is required";
    if (form.price === "" || isNaN(form.price) || Number(form.price) < 0)
      e.price = "Valid price required";
    if (form.quantity === "" || isNaN(form.quantity) || Number(form.quantity) < 0)
      e.quantity = "Valid quantity required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      ...form,
      price: parseFloat(form.price),
      quantity: parseInt(form.quantity, 10),
    });
  };

  const field = (key, label, type = "text", placeholder = "") => (
    <div className={styles.field}>
      <label className={styles.label}>{label}</label>
      <input
        className={`${styles.input} ${errors[key] ? styles.inputError : ""}`}
        type={type}
        value={form[key]}
        placeholder={placeholder}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
      {errors[key] && <span className={styles.errorMsg}>{errors[key]}</span>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      {field("name", "Product Name", "text", "e.g. Wireless Mouse")}
      {field("sku", "SKU / Code", "text", "e.g. WM-001")}
      <div className={styles.row}>
        {field("price", "Price ($)", "number", "0.00")}
        {field("quantity", "Quantity", "number", "0")}
      </div>
      <div className={styles.field}>
        <label className={styles.label}>Description (optional)</label>
        <textarea
          className={styles.textarea}
          value={form.description}
          placeholder="Product description..."
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
        />
      </div>
      <div className={styles.formActions}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    productApi.getAll()
      .then((r) => setProducts(r.data))
      .catch(() => toast.error("Failed to load products"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = (data) => {
    setSaving(true);
    productApi.create(data)
      .then(() => { toast.success("Product created"); setShowModal(false); load(); })
      .catch((e) => toast.error(e.response?.data?.detail || "Failed to create product"))
      .finally(() => setSaving(false));
  };

  const handleUpdate = (data) => {
    setSaving(true);
    productApi.update(editProduct.id, data)
      .then(() => { toast.success("Product updated"); setEditProduct(null); load(); })
      .catch((e) => toast.error(e.response?.data?.detail || "Failed to update product"))
      .finally(() => setSaving(false));
  };

  const handleDelete = () => {
    productApi.delete(deleteId)
      .then(() => { toast.success("Product deleted"); setDeleteId(null); load(); })
      .catch(() => toast.error("Failed to delete product"));
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Products</h1>
          <p className={styles.pageSubtitle}>{products.length} products in inventory</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
          + Add Product
        </button>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading products...</div>
      ) : products.length === 0 ? (
        <div className={styles.empty}>No products yet. Add your first product.</div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className={styles.productName}>{p.name}</div>
                      {p.description && <div className={styles.productDesc}>{p.description}</div>}
                    </td>
                    <td><code className={styles.sku}>{p.sku}</code></td>
                    <td className={styles.price}>${p.price.toFixed(2)}</td>
                    <td>
                      <span className={`${styles.badge} ${
                        p.quantity === 0 ? styles.badgeDanger :
                        p.quantity <= 10 ? styles.badgeWarning :
                        styles.badgeSuccess
                      }`}>
                        {p.quantity}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button className={styles.editBtn} onClick={() => setEditProduct(p)}>Edit</button>
                        <button className={styles.deleteBtn} onClick={() => setDeleteId(p.id)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Product">
        <ProductForm onSubmit={handleCreate} onCancel={() => setShowModal(false)} loading={saving} />
      </Modal>

      <Modal isOpen={!!editProduct} onClose={() => setEditProduct(null)} title="Edit Product">
        {editProduct && (
          <ProductForm
            initial={{ ...editProduct, price: String(editProduct.price), quantity: String(editProduct.quantity) }}
            onSubmit={handleUpdate}
            onCancel={() => setEditProduct(null)}
            loading={saving}
          />
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        message="Are you sure you want to delete this product? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
