import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dashboardApi } from "../services/api";
import styles from "./Dashboard.module.css";

function StatCard({ label, value, icon, color, to }) {
  return (
    <Link to={to} className={styles.statCard} style={{ "--accent": color }}>
      <div className={styles.statIcon}>{icon}</div>
      <div className={styles.statInfo}>
        <span className={styles.statValue}>{value}</span>
        <span className={styles.statLabel}>{label}</span>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    dashboardApi.getStats()
      .then((res) => setStats(res.data))
      .catch(() => setError("Failed to load dashboard data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className={styles.loading}>Loading dashboard...</div>;
  if (error) return <div className={styles.error}>{error}</div>;

  return (
    <div>
      <div className={styles.header}>
        <h1 className={styles.title}>Dashboard</h1>
        <p className={styles.subtitle}>Overview of your inventory and orders</p>
      </div>

      <div className={styles.statsGrid}>
        <StatCard
          label="Total Products"
          value={stats.total_products}
          icon="📦"
          color="#1a73e8"
          to="/products"
        />
        <StatCard
          label="Total Customers"
          value={stats.total_customers}
          icon="👥"
          color="#0f9d58"
          to="/customers"
        />
        <StatCard
          label="Total Orders"
          value={stats.total_orders}
          icon="🛒"
          color="#f4b400"
          to="/orders"
        />
        <StatCard
          label="Low Stock Items"
          value={stats.low_stock_products.length}
          icon="⚠️"
          color="#db4437"
          to="/products"
        />
      </div>

      {stats.low_stock_products.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Low Stock Alert</h2>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Price</th>
                  <th>Stock</th>
                </tr>
              </thead>
              <tbody>
                {stats.low_stock_products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td><code className={styles.sku}>{p.sku}</code></td>
                    <td>${p.price.toFixed(2)}</td>
                    <td>
                      <span className={`${styles.badge} ${p.quantity === 0 ? styles.badgeDanger : styles.badgeWarning}`}>
                        {p.quantity} left
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
