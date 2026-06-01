import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { orderApi } from "../services/api";
import ConfirmDialog from "../components/ConfirmDialog";
import styles from "./PageStyles.module.css";

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    orderApi.getById(id)
      .then((r) => setOrder(r.data))
      .catch(() => toast.error("Order not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancel = () => {
    orderApi.delete(id)
      .then(() => { toast.success("Order cancelled"); navigate("/orders"); })
      .catch(() => toast.error("Failed to cancel order"));
  };

  if (loading) return <div className={styles.loading}>Loading order details...</div>;
  if (!order) return <div className={styles.empty}>Order not found.</div>;

  return (
    <div>
      <Link to="/orders">
        <button className={styles.backBtn}>← Back to Orders</button>
      </Link>

      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Order #{order.id}</h1>
          <p className={styles.pageSubtitle}>
            Placed on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
        <button className={styles.deleteBtn} onClick={() => setShowConfirm(true)}>
          Cancel Order
        </button>
      </div>

      <div className={styles.detailCard}>
        <h2 className={styles.detailTitle}>Order Information</h2>
        <div className={styles.detailGrid}>
          <div className={styles.detailItem}>
            <label>Order ID</label>
            <span>#{order.id}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Status</label>
            <span className={`${styles.badge} ${styles.badgeNeutral}`}>{order.status}</span>
          </div>
          <div className={styles.detailItem}>
            <label>Total Amount</label>
            <span style={{ fontWeight: 700, fontSize: 18 }}>${order.total_amount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {order.customer && (
        <div className={styles.detailCard}>
          <h2 className={styles.detailTitle}>Customer</h2>
          <div className={styles.detailGrid}>
            <div className={styles.detailItem}>
              <label>Name</label>
              <span>{order.customer.full_name}</span>
            </div>
            <div className={styles.detailItem}>
              <label>Email</label>
              <span>{order.customer.email}</span>
            </div>
            <div className={styles.detailItem}>
              <label>Phone</label>
              <span>{order.customer.phone}</span>
            </div>
          </div>
        </div>
      )}

      <div className={styles.detailCard}>
        <h2 className={styles.detailTitle}>Items Ordered</h2>
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className={styles.productName}>{item.product?.name || `Product #${item.product_id}`}</td>
                  <td><code className={styles.sku}>{item.product?.sku || "—"}</code></td>
                  <td>${item.unit_price.toFixed(2)}</td>
                  <td>{item.quantity}</td>
                  <td className={styles.price}>${(item.unit_price * item.quantity).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.totalRow}>
          Total: ${order.total_amount.toFixed(2)}
        </div>
      </div>

      <ConfirmDialog
        isOpen={showConfirm}
        message="Cancel this order? Stock will be restored to inventory."
        onConfirm={handleCancel}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
}
