import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllBookings, updateBookingStatus } from "../redux/bookingSlice";
import { fetchServices, createService, editService, removeService } from "../redux/serviceSlice";
import Loader from "../components/Loader";
import {
  CATEGORIES,
  STATUSES,
  formatDate,
  formatTime,
  formatPrice,
  formatDuration,
  statusClass,
  todayStr,
} from "../utils/helpers";

const emptyService = {
  name: "",
  category: "Hair",
  price: "",
  duration: "",
  image: "",
  description: "",
  includes: "",
  available: true,
};

const Admin = () => {
  const dispatch = useDispatch();
  const bookings = useSelector((state) => state.bookings);
  const services = useSelector((state) => state.services);

  const [tab, setTab] = useState("dashboard");
  const [statusFilter, setStatusFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [serviceForm, setServiceForm] = useState(emptyService);
  const [editingId, setEditingId] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [notice, setNotice] = useState("");
  const noticeTimer = useRef(null); // useRef: keeps the timer id between renders
  const [actionError, setActionError] = useState(""); // shown when a save fails

  useEffect(() => {
    document.title = "Admin | Rosewood Beauty Studio";
    dispatch(fetchAllBookings());
    dispatch(fetchServices());
  }, [dispatch]);

  // ---------- Dashboard numbers (reduce) ----------
  const stats = useMemo(() => {
    const list = bookings.list;
    const today = todayStr();
    return {
      total: list.length,
      pending: list.filter((b) => b.status === "Pending").length,
      today: list.filter((b) => b.date === today && b.status !== "Cancelled").length,
      earned: list.filter((b) => b.status === "Completed").reduce((sum, b) => sum + Number(b.total), 0),
      expected: list.filter((b) => b.status === "Confirmed").reduce((sum, b) => sum + Number(b.total), 0),
    };
  }, [bookings.list]);

  // bookings count per category for the bar chart
  const categoryCounts = useMemo(() => {
    const counts = bookings.list
      .filter((b) => b.status !== "Cancelled")
      .reduce((acc, b) => {
        const service = services.list.find((s) => s.id === b.serviceId);
        const cat = service ? service.category : "Other";
        acc[cat] = (acc[cat] || 0) + 1;
        return acc;
      }, {});
    const max = Math.max(1, ...Object.values(counts));
    return CATEGORIES.map((cat) => ({ cat, count: counts[cat] || 0, width: ((counts[cat] || 0) / max) * 100 }));
  }, [bookings.list, services.list]);

  const todaysList = useMemo(
    () =>
      bookings.list
        .filter((b) => b.date === todayStr() && b.status !== "Cancelled")
        .sort((a, b) => a.time.localeCompare(b.time)),
    [bookings.list]
  );

  // ---------- Appointments table ----------
  const filteredBookings = useMemo(
    () =>
      [...bookings.list]
        .filter((b) => statusFilter === "All" || b.status === statusFilter)
        .filter((b) => !dateFilter || b.date === dateFilter)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)),
    [bookings.list, statusFilter, dateFilter]
  );

  const changeStatus = async (id, status) => {
    setActionError("");
    try {
      // unwrap(): throws if the PATCH failed, so the notice only shows on success
      await dispatch(updateBookingStatus({ id, status })).unwrap();
      showNotice(`Booking #RW${String(id).padStart(4, "0")} marked ${status}`);
    } catch (err) {
      setActionError(typeof err === "string" ? err : err.message);
    }
  };

  const showNotice = (text) => {
    setNotice(text);
    clearTimeout(noticeTimer.current); // stop the old timer, otherwise it hides this new message early
    noticeTimer.current = setTimeout(() => setNotice(""), 3000);
  };

  // ---------- Service form ----------
  const handleServiceChange = (e) => {
    const { name, value, type, checked } = e.target;
    setServiceForm({ ...serviceForm, [name]: type === "checkbox" ? checked : value });
    setFormErrors({ ...formErrors, [name]: "" });
  };

  const validateService = () => {
    const err = {};
    if (serviceForm.name.trim().length < 3) err.name = "Name is required";
    if (!serviceForm.price || Number(serviceForm.price) <= 0) err.price = "Enter a valid price";
    if (!serviceForm.duration || Number(serviceForm.duration) < 10) err.duration = "At least 10 minutes";
    if (serviceForm.description.trim().length < 10) err.description = "Write a short description";
    setFormErrors(err);
    return Object.keys(err).length === 0;
  };

  const saveService = async (e) => {
    e.preventDefault();
    if (!validateService()) return;

    const data = {
      name: serviceForm.name.trim(),
      category: serviceForm.category,
      price: Number(serviceForm.price),
      duration: Number(serviceForm.duration),
      image: serviceForm.image.trim() || "/images/salon/salon-default.jpg", // salon photo when left empty
      description: serviceForm.description.trim(),
      includes: serviceForm.includes
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean),
      available: serviceForm.available,
    };

    setActionError("");
    try {
      if (editingId) {
        const old = services.list.find((s) => s.id === editingId);
        await dispatch(editService({ ...old, ...data, id: editingId })).unwrap();
        showNotice("Service updated");
      } else {
        await dispatch(createService({ ...data, rating: 0 })).unwrap();
        showNotice("Service added");
      }
      setServiceForm(emptyService);
      setEditingId(null);
    } catch (err) {
      setActionError(typeof err === "string" ? err : err.message); // keep the form so nothing typed is lost
    }
  };

  const startEdit = (service) => {
    setEditingId(service.id);
    setServiceForm({ ...service, includes: service.includes.join(", ") });
    setFormErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setServiceForm(emptyService);
    setFormErrors({});
  };

  const deleteServiceItem = async (service) => {
    if (!window.confirm(`Delete "${service.name}"? This cannot be undone.`)) return;
    setActionError("");
    try {
      await dispatch(removeService(service.id)).unwrap();
      showNotice("Service deleted");
    } catch (err) {
      setActionError(typeof err === "string" ? err : err.message);
    }
  };

  const loading = bookings.loading || services.loading;

  return (
    <div className="container py-4">
      <h1 className="h2 fw-bold mb-3">Admin panel</h1>

      <ul className="nav nav-tabs mb-4">
        {[
          ["dashboard", "Dashboard"],
          ["appointments", "Appointments"],
          ["services", "Services"],
        ].map(([key, label]) => (
          <li className="nav-item" key={key}>
            <button className={`nav-link ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
              {label}
            </button>
          </li>
        ))}
      </ul>

      {notice && <div className="alert alert-success py-2">{notice}</div>}
      {actionError && <div className="alert alert-danger py-2">{actionError}</div>}
      {loading && <Loader />}
      {(bookings.error || services.error) && (
        <div className="alert alert-danger">{bookings.error || services.error}</div>
      )}

      {/* ================= DASHBOARD ================= */}
      {tab === "dashboard" && !loading && (
        <>
          <div className="row g-3 mb-4">
            {[
              ["Total bookings", stats.total],
              ["Pending", stats.pending],
              ["Today", stats.today],
              ["Earned (completed)", formatPrice(stats.earned)],
              ["Expected (confirmed)", formatPrice(stats.expected)],
            ].map(([label, value]) => (
              <div className="col-6 col-md-4 col-xl" key={label}>
                <div className="card stat-card p-3 h-100">
                  <span className="small text-body-secondary">{label}</span>
                  <span className="fs-3 fw-bold">{value}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-4">
            <div className="col-lg-6">
              <div className="card p-3 h-100">
                <h2 className="h6 fw-bold">Bookings by category</h2>
                {categoryCounts.map((c) => (
                  <div className="bar-row" key={c.cat}>
                    <span className="bar-label small">{c.cat}</span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${c.width}%` }}></div>
                    </div>
                    <span className="small fw-semibold">{c.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="col-lg-6">
              <div className="card p-3 h-100">
                <h2 className="h6 fw-bold">Today's appointments</h2>
                {todaysList.length === 0 ? (
                  <p className="small text-body-secondary mb-0">No appointments today.</p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {todaysList.map((b) => (
                      <li className="list-group-item px-0 d-flex justify-content-between" key={b.id}>
                        <span className="small">
                          <strong>{formatTime(b.time)}</strong> · {b.serviceName} · {b.userName}
                        </span>
                        <span className={`badge ${statusClass(b.status)}`}>{b.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ================= APPOINTMENTS ================= */}
      {tab === "appointments" && !loading && (
        <>
          <div className="row g-2 mb-3">
            <div className="col-6 col-md-3">
              <label htmlFor="statusFilter" className="form-label small fw-semibold">Status</label>
              <select id="statusFilter" className="form-select form-select-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="All">All</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <label htmlFor="dateFilter" className="form-label small fw-semibold">Date</label>
              <input id="dateFilter" type="date" className="form-control form-control-sm" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
            </div>
            <div className="col-12 col-md-2 d-flex align-items-end">
              <button className="btn btn-sm btn-outline-secondary" onClick={() => { setStatusFilter("All"); setDateFilter(""); }}>
                Clear
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle small">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Stylist</th>
                  <th>Date & time</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => (
                  <tr key={b.id}>
                    <td>#RW{String(b.id).padStart(4, "0")}</td>
                    <td>
                      {b.userName}
                      <div className="text-body-secondary">{b.phone}</div>
                    </td>
                    <td>
                      {b.serviceName}
                      {b.notes && <div className="text-body-secondary">Note: {b.notes}</div>}
                    </td>
                    <td>{b.stylistName}</td>
                    <td>
                      {formatDate(b.date)}
                      <div className="text-body-secondary">{formatTime(b.time)} · {formatDuration(b.duration)}</div>
                    </td>
                    <td>{formatPrice(b.total)}</td>
                    <td>
                      <select
                        className={`form-select form-select-sm status-select ${statusClass(b.status)}`}
                        value={b.status}
                        onChange={(e) => changeStatus(b.id, e.target.value)}
                        aria-label="Change status"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan="7" className="text-center text-body-secondary py-4">No bookings found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ================= SERVICES ================= */}
      {tab === "services" && !loading && (
        <div className="row g-4">
          <div className="col-lg-4">
            <form className="card p-3" onSubmit={saveService} noValidate>
              <h2 className="h6 fw-bold">{editingId ? "Edit service" : "Add new service"}</h2>

              <div className="mb-2">
                <label htmlFor="sName" className="form-label small fw-semibold">Name</label>
                <input id="sName" name="name" className={`form-control form-control-sm ${formErrors.name ? "is-invalid" : ""}`} value={serviceForm.name} onChange={handleServiceChange} />
                <div className="invalid-feedback">{formErrors.name}</div>
              </div>

              <div className="mb-2">
                <label htmlFor="sCategory" className="form-label small fw-semibold">Category</label>
                <select id="sCategory" name="category" className="form-select form-select-sm" value={serviceForm.category} onChange={handleServiceChange}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="row g-2 mb-2">
                <div className="col-6">
                  <label htmlFor="sPrice" className="form-label small fw-semibold">Price (₹)</label>
                  <input id="sPrice" type="number" name="price" className={`form-control form-control-sm ${formErrors.price ? "is-invalid" : ""}`} value={serviceForm.price} onChange={handleServiceChange} />
                  <div className="invalid-feedback">{formErrors.price}</div>
                </div>
                <div className="col-6">
                  <label htmlFor="sDuration" className="form-label small fw-semibold">Duration (min)</label>
                  <input id="sDuration" type="number" name="duration" step="5" className={`form-control form-control-sm ${formErrors.duration ? "is-invalid" : ""}`} value={serviceForm.duration} onChange={handleServiceChange} />
                  <div className="invalid-feedback">{formErrors.duration}</div>
                </div>
              </div>

              <div className="mb-2">
                <label htmlFor="sImage" className="form-label small fw-semibold">Image URL</label>
                <input id="sImage" name="image" className="form-control form-control-sm" placeholder="Leave empty to use a salon photo" value={serviceForm.image} onChange={handleServiceChange} />
              </div>

              <div className="mb-2">
                <label htmlFor="sDesc" className="form-label small fw-semibold">Description</label>
                <textarea id="sDesc" name="description" rows="2" className={`form-control form-control-sm ${formErrors.description ? "is-invalid" : ""}`} value={serviceForm.description} onChange={handleServiceChange}></textarea>
                <div className="invalid-feedback">{formErrors.description}</div>
              </div>

              <div className="mb-2">
                <label htmlFor="sIncludes" className="form-label small fw-semibold">Includes (comma separated)</label>
                <input id="sIncludes" name="includes" className="form-control form-control-sm" placeholder="Wash, Cut, Blow Dry" value={serviceForm.includes} onChange={handleServiceChange} />
              </div>

              <div className="form-check mb-3">
                <input id="sAvailable" type="checkbox" name="available" className="form-check-input" checked={serviceForm.available} onChange={handleServiceChange} />
                <label htmlFor="sAvailable" className="form-check-label small">Taking bookings</label>
              </div>

              <div className="d-flex gap-2">
                <button className="btn btn-sm btn-rose">{editingId ? "Update" : "Add service"}</button>
                {editingId && (
                  <button type="button" className="btn btn-sm btn-outline-secondary" onClick={cancelEdit}>Cancel</button>
                )}
              </div>
            </form>
          </div>

          <div className="col-lg-8">
            <div className="table-responsive">
              <table className="table table-hover align-middle small">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {services.list.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          <img src={s.image} alt="" className="table-thumb" />
                          {s.name}
                        </div>
                      </td>
                      <td>{s.category}</td>
                      <td>{formatPrice(s.price)}</td>
                      <td>{formatDuration(s.duration)}</td>
                      <td>
                        {s.available ? (
                          <span className="badge bg-success">Active</span>
                        ) : (
                          <span className="badge bg-secondary">Paused</span>
                        )}
                      </td>
                      <td className="text-nowrap">
                        <button className="btn btn-sm btn-outline-primary me-1" onClick={() => startEdit(s)}>Edit</button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteServiceItem(s)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
