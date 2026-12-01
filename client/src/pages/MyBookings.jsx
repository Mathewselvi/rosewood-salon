import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchUserBookings, updateBookingStatus } from "../redux/bookingSlice";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import {
  formatDate,
  formatTime,
  formatPrice,
  formatDuration,
  statusClass,
  todayStr,
} from "../utils/helpers";

const STEPS = ["Pending", "Confirmed", "Completed"];

const MyBookings = () => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const location = useLocation();
  const { list, loading, error } = useSelector((state) => state.bookings);
  const [tab, setTab] = useState("upcoming");
  const [message, setMessage] = useState(location.state?.message || "");
  const [actionError, setActionError] = useState(""); // shown when cancelling fails

  useEffect(() => {
    document.title = "My Appointments | Rosewood Beauty Studio";
    dispatch(fetchUserBookings(user.id));
  }, [dispatch, user.id]);

  // hide the success message after a few seconds
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  // split bookings into tabs
  const grouped = useMemo(() => {
    const today = todayStr();
    const sorted = [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return {
      upcoming: sorted.filter(
        (b) => b.date >= today && (b.status === "Pending" || b.status === "Confirmed")
      ),
      past: sorted
        .filter((b) => b.status === "Completed" || (b.date < today && b.status !== "Cancelled"))
        .reverse(),
      cancelled: sorted.filter((b) => b.status === "Cancelled").reverse(),
    };
  }, [list]);

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel ${booking.serviceName} on ${formatDate(booking.date)}?`)) return;
    setActionError("");
    try {
      // unwrap(): waits for the PATCH and throws if it failed,
      // so "cancelled" is only shown when the server really saved it
      await dispatch(updateBookingStatus({ id: booking.id, status: "Cancelled" })).unwrap();
      setMessage("Appointment cancelled.");
    } catch (err) {
      setActionError(typeof err === "string" ? err : err.message);
    }
  };

  const shown = grouped[tab];

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h1 className="h2 fw-bold mb-0">My appointments</h1>
        <button className="btn btn-outline-secondary btn-sm no-print" onClick={() => window.print()}>
          Print
        </button>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {actionError && <div className="alert alert-danger">{actionError}</div>}

      <ul className="nav nav-pills mb-4 no-print">
        {[
          ["upcoming", "Upcoming"],
          ["past", "Past"],
          ["cancelled", "Cancelled"],
        ].map(([key, label]) => (
          <li className="nav-item" key={key}>
            <button className={`nav-link ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
              {label} ({grouped[key].length})
            </button>
          </li>
        ))}
      </ul>

      {loading && <Loader text="Loading your appointments..." />}
      {error && <div className="alert alert-danger">{error}</div>}

      {!loading && shown.length === 0 && (
        <div className="text-center py-5">
          <p className="text-body-secondary">Nothing here yet.</p>
          <Link to="/services" className="btn btn-rose">Book a service</Link>
        </div>
      )}

      <div className="row g-3">
        {shown.map((b) => (
          <div className="col-md-6" key={b.id}>
            <div className="card booking-item h-100 p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <h5 className="mb-0">{b.serviceName}</h5>
                  <p className="small text-body-secondary mb-0">with {b.stylistName}</p>
                </div>
                <span className={`badge ${statusClass(b.status)}`}>{b.status}</span>
              </div>

              <div className="row small mt-3 g-2">
                <div className="col-6">
                  <span className="text-body-secondary d-block">Date</span>
                  {formatDate(b.date)}
                </div>
                <div className="col-6">
                  <span className="text-body-secondary d-block">Time</span>
                  {formatTime(b.time)} · {formatDuration(b.duration)}
                </div>
                <div className="col-6">
                  <span className="text-body-secondary d-block">Amount</span>
                  {formatPrice(b.total)}
                  {b.coupon && <span className="text-success"> ({b.coupon})</span>}
                </div>
                <div className="col-6">
                  <span className="text-body-secondary d-block">Booking ID</span>
                  #RW{String(b.id).padStart(4, "0")}
                </div>
              </div>

              {b.notes && <p className="small mt-2 mb-0">Note: {b.notes}</p>}

              {/* status progress (not shown for cancelled) */}
              {b.status !== "Cancelled" && (
                <div className="status-track mt-3">
                  {STEPS.map((step) => (
                    <span
                      key={step}
                      className={STEPS.indexOf(step) <= STEPS.indexOf(b.status) ? "done" : ""}
                    >
                      {step}
                    </span>
                  ))}
                </div>
              )}

              {tab === "upcoming" && (
                <button className="btn btn-sm btn-outline-danger mt-3 align-self-start no-print" onClick={() => handleCancel(b)}>
                  Cancel appointment
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyBookings;
