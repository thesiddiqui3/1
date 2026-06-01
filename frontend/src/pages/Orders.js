import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { orderApi, customerApi, productApi } from "../services/api";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import styles from "./PageStyles.module.css";

function OrderForm({ customers, products, onSubmit, onCancel, loading }) {
  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState([{ product_id: "", quantity: 1 }]);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!customerId) e.customer = "Please select a customer";
    items.forEach((item, i) => {
      if (!item.product_id) e[`product_${i}`] = "Select a product";
      if (!item.quantity || item.quantity < 1) e[`qty_${i}`] = "Min 1";
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      customer_id: parseInt(customerId),
      items: items.map((i) => ({
        product_id: parseInt(i.product_id),
        quantity: parseInt(i.quantity),
      })),
    });
  };

  const addItem = () => setItems([...items, { product_id: "", quantity: 1 }]);

  const removeItem = (idx) => setItems(items.filter((_, i) => i !== idx));

  const updateItem = (idx, key, val) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [key]: val };
    setItems(updated);
  };

  const selectedProductIds = items.map((i) => i.product_id).filter(Boolean);

  const computedTotal = items.reduce((sum, item) => {
    const p = products.find((p) => String(p.id) === String(item.product_id));
    return p ? sum + p.price * (parseInt(item.quantity) || 0) : sum;
  }, 0);

  return (
    <form onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label className={styles.label}>Customer</label>
        <select
          className={`${styles.select} ${errors.customer ? styles.inputError : ""}`}
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
        >
          <option value="">Select a customer...</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.full_name} ({c.email})</option>
          ))}
        </select>
        {errors.customer && <span className={styles.errorMsg}>{errors.customer}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label}>Order Items</label>
        <div className={styles.orderItems}>
          {items.map((item, idx) => (
            <div key={idx} className={styles.orderItem}>
              <div>
                <select
                  className={`${styles.select} ${errors[`product_${idx}`] ? styles.inputError : ""}`}
                  value={item.product_id}
                  onChange={(e) => updateItem(idx, "product_id", e.target.value)}
                >
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={
                        selectedProductIds.includes(String(p.id)) &&
                        String(item.product_id) !== String(p.id)
                      }
                    >
                      {p.name} — ${p.price.toFixed(2)} (stock: {p.quantity})
                    </option>
                  ))}
                </select>
                {errors[`product_${idx}`] && (
                  <span className={styles.errorMsg}>{errors[`product_${idx}`]}</span>
                )}
              </div>
              <div>
                <input
                  type="number"
                  className={`${styles.input} ${errors[`qty_${idx}`] ? styles.inputError : ""}`}
                  value={item.quantity}
                  min="1"
                  onChange={(e) => updateItem(idx, "quantity", e.target.value)}
                />
                {errors[`qty_${idx}`] && (
                  <span className={styles.errorMsg}>{errors[`qty_${idx}`]}</span>
                )}
              </div>
              {items.length > 1 && (
                <button type="button" className={styles.removeItemBtn} onClick={() => removeItem(idx)}>
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button" className={styles.addItemBtn} onClick={addItem}>
          + Add Item
        </button>
      </div>

      {computedTotal > 0 && (
        <div className={styles.field}>
          <div style={{ textAlign: "right", fontWeight: 600, color: "#1e293b" }}>
            Estimated Total: ${computedTotal.toFixed(2)}
          </div>
        </div>
      )}

      <div className={styles.formActions}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? "Placing..." : "Place Order"}
        </button>
      </div>
    </form>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([orderApi.getAll(), customerApi.getAll(), productApi.getAll()])
      .then(([ordersRes, customersRes, productsRes]) => {
        setOrders(ordersRes.data);
        setCustomers(customersRes.data);
        setProducts(productsRes.data);
      })
      .catch(() => toast.error("Failed to load data"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = (data) => {
    setSaving(true);
    orderApi.create(data)
      .then(() => { toast.success("Order placed successfully"); setShowModal(false); load(); })
      .catch((e) => toast.error(e.response?.data?.detail || "Failed to place order"))
      .finally(() => setSaving(false));
  };

  const handleDelete = () => {
    orderApi.delete(deleteId)
      .then(() => { toast.success("Order cancelled"); setDeleteId(null); load(); })
      .catch(() => toast.error("Failed to cancel order"));
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Orders</h1>
          <p className={styles.pageSubtitle}>{orders.length} orders total</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
          + New Order
        </button>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className={styles.empty}>No orders yet. Place your first order.</div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/orders/${o.id}`} style={{ color: "#1a73e8", fontWeight: 600 }}>
                        #{o.id}
                      </Link>
                    </td>
                    <td>{o.customer?.full_name || "—"}</td>
                    <td>{o.items?.length || 0} item(s)</td>
                    <td className={styles.price}>${o.total_amount.toFixed(2)}</td>
                    <td>
                      <span className={`${styles.badge} ${styles.badgeNeutral}`}>{o.status}</span>
                    </td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className={styles.actions}>
                        <Link to={`/orders/${o.id}`}>
                          <button className={styles.editBtn}>View</button>
                        </Link>
                        <button className={styles.deleteBtn} onClick={() => setDeleteId(o.id)}>
                          Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="New Order">
        <OrderForm
          customers={customers}
          products={products}
          onSubmit={handleCreate}
          onCancel={() => setShowModal(false)}
          loading={saving}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        message="Are you sure you want to cancel this order? Stock will be restored."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
