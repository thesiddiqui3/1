import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { customerApi } from "../services/api";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import styles from "./PageStyles.module.css";

const INITIAL_FORM = { full_name: "", email: "", phone: "" };

function CustomerForm({ onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = "Full name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "Invalid email format";
    if (!form.phone.trim()) e.phone = "Phone number is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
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
      {field("full_name", "Full Name", "text", "e.g. John Smith")}
      {field("email", "Email Address", "email", "john@example.com")}
      {field("phone", "Phone Number", "tel", "+1 555-000-0000")}
      <div className={styles.formActions}>
        <button type="button" className={styles.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" className={styles.submitBtn} disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    customerApi.getAll()
      .then((r) => setCustomers(r.data))
      .catch(() => toast.error("Failed to load customers"))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleCreate = (data) => {
    setSaving(true);
    customerApi.create(data)
      .then(() => { toast.success("Customer added"); setShowModal(false); load(); })
      .catch((e) => toast.error(e.response?.data?.detail || "Failed to create customer"))
      .finally(() => setSaving(false));
  };

  const handleDelete = () => {
    customerApi.delete(deleteId)
      .then(() => { toast.success("Customer deleted"); setDeleteId(null); load(); })
      .catch(() => toast.error("Failed to delete customer"));
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Customers</h1>
          <p className={styles.pageSubtitle}>{customers.length} registered customers</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
          + Add Customer
        </button>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading customers...</div>
      ) : customers.length === 0 ? (
        <div className={styles.empty}>No customers yet. Add your first customer.</div>
      ) : (
        <div className={styles.tableCard}>
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className={styles.productName}>{c.full_name}</td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                    <td>{new Date(c.created_at).toLocaleDateString()}</td>
                    <td>
                      <button className={styles.deleteBtn} onClick={() => setDeleteId(c.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Customer">
        <CustomerForm onSubmit={handleCreate} onCancel={() => setShowModal(false)} loading={saving} />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        message="Are you sure you want to delete this customer? This will also affect their orders."
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
