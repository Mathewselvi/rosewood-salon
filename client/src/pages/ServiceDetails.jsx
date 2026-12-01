import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { createBooking } from "../redux/bookingSlice";
import { editService } from "../redux/serviceSlice";
import {
  getServiceById,
  getStylists,
  getReviewsByService,
  getBookingsByStylistDate,
  addReview,
} from "../services/apiService";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import StarRating from "../components/StarRating";
import TimeSlots from "../components/TimeSlots";
import {
  formatPrice,
  formatDuration,
  formatDate,
  formatTime,
  todayStr,
  generateSlots,
  isSlotBooked,
  isPastSlot,
  getDiscount,
  whatsappLink,
  COUPONS,
} from "../utils/helpers";

const ServiceDetails = () => {
  const { id } = useParams(); // service id from URL
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useAuth();

  const [service, setService] = useState(null);
  const [stylists, setStylists] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // controlled booking form
  const [form, setForm] = useState({
    stylistId: "",
    date: todayStr(),
    time: "",
    name: user?.name || "",
    phone: user?.phone || "",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [dayBookings, setDayBookings] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // coupon: uncontrolled input read with useRef
  const couponRef = useRef(null);
  const [coupon, setCoupon] = useState({ code: "", discount: 0, message: "" });

  // review form
  const [review, setReview] = useState({ rating: 0, comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");

  const bookingRef = useRef(null); // scroll to booking form

  // load service, stylists and reviews when the id changes
  useEffect(() => {
    setLoading(true);
    setPageError("");
    Promise.all([getServiceById(id), getStylists(), getReviewsByService(id)])
      .then(([serviceData, stylistData, reviewData]) => {
        setService(serviceData);
        setStylists(stylistData);
        setReviews(reviewData.reverse());
        document.title = `${serviceData.name} | Rosewood Beauty Studio`;
      })
      .catch((err) => setPageError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // load that stylist's bookings for the selected date (for slot clash check)
  useEffect(() => {
    if (!form.stylistId || !form.date) {
      setDayBookings([]);
      return;
    }
    setSlotsLoading(true);
    getBookingsByStylistDate(form.stylistId, form.date)
      .then(setDayBookings)
      .catch(() => setDayBookings([]))
      .finally(() => setSlotsLoading(false));
  }, [form.stylistId, form.date]);

  // only stylists who do this category
  const matchingStylists = useMemo(
    () => (service ? stylists.filter((st) => st.specialties.includes(service.category)) : []),
    [stylists, service]
  );

  const slots = useMemo(() => (service ? generateSlots(service.duration) : []), [service]);

  // price summary
  const summary = useMemo(() => {
    const price = service?.price || 0;
    const discount = coupon.discount;
    return { price, discount, total: price - discount };
  }, [service, coupon.discount]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const updated = { ...prev, [name]: value };
      // new stylist or new date means the old time may not be free
      if (name === "stylistId" || name === "date") updated.time = "";
      return updated;
    });
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const selectTime = (time) => {
    setForm((prev) => ({ ...prev, time }));
    setErrors((prev) => ({ ...prev, time: "" }));
  };

  const applyCoupon = () => {
    const code = couponRef.current.value.trim().toUpperCase();
    if (!code) return;
    const discount = getDiscount(code, service.price);
    if (discount > 0) {
      setCoupon({ code, discount, message: `${code} applied: ${COUPONS[code]}% off` });
    } else {
      setCoupon({ code: "", discount: 0, message: "Invalid coupon code" });
    }
  };

  const removeCoupon = () => {
    couponRef.current.value = "";
    setCoupon({ code: "", discount: 0, message: "" });
  };

  const validate = () => {
    const err = {};
    if (!form.stylistId) err.stylistId = "Please choose a stylist";
    if (!form.date) err.date = "Please choose a date";
    else if (form.date < todayStr()) err.date = "Date cannot be in the past";
    if (!form.time) err.time = "Please pick a time slot";
    if (form.name.trim().length < 3) err.name = "Enter your full name";
    if (!/^[6-9]\d{9}$/.test(form.phone)) err.phone = "Enter a valid 10-digit mobile number";
    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    try {
      // check again just before saving: someone else may have booked meanwhile
      const latest = await getBookingsByStylistDate(form.stylistId, form.date);
      if (isSlotBooked(latest, form.time, service.duration)) {
        setDayBookings(latest);
        setForm((prev) => ({ ...prev, time: "" }));
        setFormError("Sorry, this slot was just booked. Please pick another time.");
        return;
      }

      const stylist = stylists.find((st) => st.id === Number(form.stylistId));
      const booking = {
        userId: user.id,
        userName: form.name.trim(),
        phone: form.phone,
        serviceId: service.id,
        serviceName: service.name,
        stylistId: stylist.id,
        stylistName: stylist.name,
        date: form.date,
        time: form.time,
        duration: service.duration,
        price: summary.price,
        discount: summary.discount,
        total: summary.total,
        coupon: coupon.code,
        notes: form.notes.trim(),
        status: "Pending",
        createdAt: new Date().toISOString(),
      };

      await dispatch(createBooking(booking)).unwrap();
      navigate("/my-bookings", {
        state: { message: `Appointment requested for ${formatDate(form.date)} at ${formatTime(form.time)}.` },
      });
    } catch (err) {
      setFormError(typeof err === "string" ? err : err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = () => {
    const stylist = stylists.find((st) => st.id === Number(form.stylistId));
    let msg = `Hi Rosewood, I'd like to book "${service.name}" (${formatPrice(summary.total)}).`;
    if (form.date) msg += `\nDate: ${formatDate(form.date)}`;
    if (form.time) msg += `\nTime: ${formatTime(form.time)}`;
    if (stylist) msg += `\nStylist: ${stylist.name}`;
    if (form.name) msg += `\nName: ${form.name}`;
    return msg;
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (review.rating === 0 || review.comment.trim().length < 5) {
      setReviewMsg("Please give a star rating and write at least a few words.");
      return;
    }
    try {
      const saved = await addReview({
        serviceId: service.id,
        userName: user.name,
        rating: review.rating,
        comment: review.comment.trim(),
        date: todayStr(),
      });
      const updatedReviews = [saved, ...reviews];
      setReviews(updatedReviews);

      // update the service's average rating (reduce)
      const avg = updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length;
      const updatedService = { ...service, rating: Number(avg.toFixed(1)) };
      await dispatch(editService(updatedService)).unwrap();
      setService(updatedService);

      setReview({ rating: 0, comment: "" });
      setReviewMsg("Thanks for your review!");
    } catch (err) {
      setReviewMsg(typeof err === "string" ? err : err.message);
    }
  };

  if (loading) return <Loader text="Loading service..." />;

  if (pageError || !service) {
    return (
      <div className="container py-5 text-center">
        <p className="text-danger">{pageError || "Service not found."}</p>
        <Link to="/services" className="btn btn-rose">Back to services</Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb">
        <ol className="breadcrumb small">
          <li className="breadcrumb-item"><Link to="/services">Services</Link></li>
          <li className="breadcrumb-item">{service.category}</li>
          <li className="breadcrumb-item active">{service.name}</li>
        </ol>
      </nav>

      <div className="row g-4">
        {/* Left: details + reviews */}
        <div className="col-lg-7">
          <img src={service.image} alt={service.name} className="detail-img mb-3" />
          <span className="badge text-bg-light border mb-2">{service.category}</span>
          <h1 className="h2 fw-bold">{service.name}</h1>
          <p className="text-body-secondary mb-2">
            <StarRating value={service.rating} /> {service.rating} ({reviews.length} reviews) ·{" "}
            {formatDuration(service.duration)}
          </p>
          <p>{service.description}</p>

          <h2 className="h6 fw-bold mt-4">What's included</h2>
          <div className="d-flex flex-wrap gap-2 mb-3">
            {service.includes.map((item) => (
              <span key={item} className="badge rounded-pill include-pill">{item}</span>
            ))}
          </div>

          <button
            className="btn btn-outline-secondary btn-sm d-lg-none"
            onClick={() => bookingRef.current.scrollIntoView({ behavior: "smooth" })}
          >
            Go to booking form ↓
          </button>

          {/* Reviews */}
          <section className="mt-5">
            <h2 className="h5 fw-bold">Reviews</h2>

            {user ? (
              <form className="card p-3 mb-3" onSubmit={submitReview}>
                <label className="form-label small fw-semibold mb-1">Your rating</label>
                <StarRating
                  value={review.rating}
                  size="1.4rem"
                  onChange={(r) => setReview((prev) => ({ ...prev, rating: r }))}
                />
                <label htmlFor="comment" className="form-label small fw-semibold mt-2">Your review</label>
                <textarea
                  id="comment"
                  className="form-control"
                  rows="2"
                  value={review.comment}
                  onChange={(e) => setReview((prev) => ({ ...prev, comment: e.target.value }))}
                  placeholder="How was your visit?"
                ></textarea>
                {reviewMsg && <p className="small mt-2 mb-0">{reviewMsg}</p>}
                <button className="btn btn-sm btn-rose mt-2 align-self-start">Post review</button>
              </form>
            ) : (
              <p className="small">
                <Link to="/login" state={{ from: location.pathname }}>Login</Link> to write a review.
              </p>
            )}

            {reviews.length === 0 && <p className="small text-body-secondary">No reviews yet.</p>}
            {reviews.map((r) => (
              <div className="review-item" key={r.id}>
                <div className="d-flex justify-content-between">
                  <strong>{r.userName}</strong>
                  <span className="small text-body-secondary">{formatDate(r.date)}</span>
                </div>
                <StarRating value={r.rating} />
                <p className="mb-0 small">{r.comment}</p>
              </div>
            ))}
          </section>
        </div>

        {/* Right: booking form */}
        <div className="col-lg-5">
          <div className="card booking-card p-4" ref={bookingRef}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">Book appointment</h2>
              <span className="fs-5 fw-bold text-rose">{formatPrice(service.price)}</span>
            </div>

            {!service.available ? (
              <div className="alert alert-secondary mb-0">
                This service is not taking bookings right now. Please check again later or call us.
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                {/* Stylist */}
                <div className="mb-3">
                  <label htmlFor="stylistId" className="form-label small fw-semibold">Stylist</label>
                  <select
                    id="stylistId"
                    name="stylistId"
                    className={`form-select ${errors.stylistId ? "is-invalid" : ""}`}
                    value={form.stylistId}
                    onChange={handleChange}
                  >
                    <option value="">Choose a stylist</option>
                    {matchingStylists.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.role})
                      </option>
                    ))}
                  </select>
                  <div className="invalid-feedback">{errors.stylistId}</div>
                </div>

                {/* Date */}
                <div className="mb-3">
                  <label htmlFor="date" className="form-label small fw-semibold">Date</label>
                  <input
                    id="date"
                    type="date"
                    name="date"
                    min={todayStr()}
                    className={`form-control ${errors.date ? "is-invalid" : ""}`}
                    value={form.date}
                    onChange={handleChange}
                  />
                  <div className="invalid-feedback">{errors.date}</div>
                </div>

                {/* Time slots */}
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Time</label>
                  {!form.stylistId ? (
                    <p className="small text-body-secondary mb-0">Choose a stylist to see free slots.</p>
                  ) : slotsLoading ? (
                    <p className="small text-body-secondary mb-0">Checking free slots...</p>
                  ) : (
                    <TimeSlots
                      slots={slots}
                      selected={form.time}
                      onSelect={selectTime}
                      isBooked={(slot) => isSlotBooked(dayBookings, slot, service.duration)}
                      isPast={(slot) => isPastSlot(form.date, slot)}
                    />
                  )}
                  {errors.time && <div className="text-danger small mt-1">{errors.time}</div>}
                </div>

                {/* Name + phone */}
                <div className="row g-2 mb-3">
                  <div className="col-sm-6">
                    <label htmlFor="name" className="form-label small fw-semibold">Name</label>
                    <input
                      id="name"
                      name="name"
                      className={`form-control ${errors.name ? "is-invalid" : ""}`}
                      value={form.name}
                      onChange={handleChange}
                    />
                    <div className="invalid-feedback">{errors.name}</div>
                  </div>
                  <div className="col-sm-6">
                    <label htmlFor="phone" className="form-label small fw-semibold">Mobile</label>
                    <input
                      id="phone"
                      name="phone"
                      inputMode="numeric"
                      maxLength="10"
                      className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                      value={form.phone}
                      onChange={handleChange}
                    />
                    <div className="invalid-feedback">{errors.phone}</div>
                  </div>
                </div>

                <div className="mb-3">
                  <label htmlFor="notes" className="form-label small fw-semibold">Notes (optional)</label>
                  <input
                    id="notes"
                    name="notes"
                    className="form-control"
                    placeholder="Sensitive skin, hair length, etc."
                    value={form.notes}
                    onChange={handleChange}
                  />
                </div>

                {/* Coupon (uncontrolled) */}
                <div className="mb-3">
                  <label htmlFor="coupon" className="form-label small fw-semibold">Coupon</label>
                  <div className="input-group">
                    <input id="coupon" ref={couponRef} className="form-control" placeholder="Enter code" />
                    {coupon.code ? (
                      <button type="button" className="btn btn-outline-secondary" onClick={removeCoupon}>Remove</button>
                    ) : (
                      <button type="button" className="btn btn-outline-secondary" onClick={applyCoupon}>Apply</button>
                    )}
                  </div>
                  {coupon.message && (
                    <div className={`small mt-1 ${coupon.code ? "text-success" : "text-danger"}`}>{coupon.message}</div>
                  )}
                </div>

                {/* Summary */}
                <div className="price-summary mb-3">
                  <div className="d-flex justify-content-between small">
                    <span>Service price</span>
                    <span>{formatPrice(summary.price)}</span>
                  </div>
                  {summary.discount > 0 && (
                    <div className="d-flex justify-content-between small text-success">
                      <span>Discount</span>
                      <span>− {formatPrice(summary.discount)}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between fw-bold mt-1">
                    <span>Pay at salon</span>
                    <span>{formatPrice(summary.total)}</span>
                  </div>
                </div>

                {formError && <div className="alert alert-danger py-2 small">{formError}</div>}

                <div className="d-grid gap-2">
                  <button type="submit" className="btn btn-rose" disabled={submitting}>
                    {submitting ? "Booking..." : user ? "Confirm booking" : "Login to book"}
                  </button>
                  <a
                    href={whatsappLink(whatsappMessage())}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline-success"
                  >
                    Book on WhatsApp
                  </a>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ServiceDetails;
