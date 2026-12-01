import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchServices } from "../redux/serviceSlice";
import { getStylists } from "../services/apiService";
import ServiceCard from "../components/ServiceCard";
import Loader from "../components/Loader";
import useLocalStorage from "../hooks/useLocalStorage";
import {
  CATEGORIES,
  COUPONS,
  OPEN_TIME,
  CLOSE_TIME,
  formatTime,
  formatPrice,
  whatsappLink,
} from "../utils/helpers";

// Bridal packages: text only. Each one links to services that already exist.
const BRIDAL_PACKAGES = [
  {
    when: "2 to 4 weeks before",
    name: "Pre-bridal care",
    items: ["Gold Facial", "Keratin Smoothening", "Full Arms Waxing", "Gel Manicure"],
    link: "/services",
    linkText: "Choose your services",
  },
  {
    when: "On the wedding day",
    name: "Bridal makeup",
    items: ["Trial look", "HD makeup", "Hairstyling", "Saree draping", "Jewellery setting"],
    link: "/services?category=Makeup",
    linkText: "Book bridal makeup",
  },
  {
    when: "Engagement or reception",
    name: "Party makeup",
    items: ["Base makeup", "Eye makeup", "Hairstyling"],
    link: "/services?category=Makeup",
    linkText: "Book party makeup",
  },
];

// Photos of the parlour, saved in client/public/images/salon (free photos from Pexels)
const GALLERY = [
  { src: "/images/salon/styling-floor.jpg", alt: "Styling chairs and mirrors", caption: "Styling floor" },
  { src: "/images/salon/makeup-station.jpg", alt: "Makeup chair and a mirror with a ring light", caption: "Makeup station" },
  { src: "/images/salon/pedicure-corner.jpg", alt: "Pedicure chairs with foot spas", caption: "Pedicure corner" },
  { src: "/images/salon/bridal-look.jpg", alt: "Bride with eye makeup and gold jewellery", caption: "Bridal look" },
];

const Home = () => {
  const dispatch = useDispatch();
  const { list, loading, error } = useSelector((state) => state.services);
  const [stylists, setStylists] = useState([]);
  const [wishlist, setWishlist] = useLocalStorage("rw_wishlist", []);

  useEffect(() => {
    document.title = "Rosewood Beauty Studio | Kakkanad";
    if (list.length === 0) dispatch(fetchServices());
    getStylists()
      .then(setStylists)
      .catch(() => setStylists([]));
  }, [dispatch, list.length]);

  // top 4 rated services that can be booked
  const popular = useMemo(
    () =>
      [...list]
        .filter((s) => s.available)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 4),
    [list]
  );

  const toggleWish = (id) =>
    setWishlist((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]));

  return (
    <>
      {/* ===== Hero: text on the left, visiting card on the right ===== */}
      <section className="hero">
        <div className="container">
          <div className="row g-4 gx-lg-5 align-items-center">
            <div className="col-lg-7 fade-up">
              <p className="eyebrow">Welcome · Ladies only · Kakkanad</p>
              <h1 className="hero-title">BEAUTY BEGINS WITH YOU!</h1>
              <p className="hero-text">
                Haircuts, facials, threading, nails and bridal makeup on Seaport–Airport Road. Choose
                your stylist and a free time here, then pay at the parlour.
              </p>
              <div className="d-flex flex-wrap gap-2 mt-4">
                <Link to="/services" className="btn btn-main btn-lg">
                  Book an appointment
                </Link>
                <Link to="/services?category=Makeup" className="btn btn-outline-main btn-lg">
                  Bridal makeup
                </Link>
              </div>
              <ul className="hero-facts">
                <li>Ladies only</li>
                <li>
                  Open daily {formatTime(OPEN_TIME)} – {formatTime(CLOSE_TIME)}
                </li>
                <li>Pay at the parlour</li>
              </ul>
            </div>

            <div className="col-lg-5">
              <div className="visit-card">
                <p className="visit-label">Visit us</p>
                <h2 className="visit-name">Rosewood Beauty Studio</h2>
                <p className="visit-address">
                  2nd Floor, Seaport–Airport Road
                  <br />
                  Kakkanad, Kochi 682030
                </p>
                <dl className="visit-list">
                  <div>
                    <dt>Open</dt>
                    <dd>
                      Every day,{" "}
                      <span className="text-nowrap">
                        {formatTime(OPEN_TIME)} – {formatTime(CLOSE_TIME)}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>+91 90000 00000</dd>
                  </div>
                  <div>
                    <dt>Walk-in</dt>
                    <dd>Welcome, but booked clients go first</dd>
                  </div>
                </dl>
                <a
                  href={whatsappLink("Hi Rosewood, I'd like to book an appointment.")}
                  target="_blank"
                  rel="noreferrer"
                  className="visit-link"
                >
                  Chat with us on WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== Offers strip: the codes come from COUPONS in helpers.js ===== */}
      <section className="offers">
        <div className="container offers-inner">
          <div>
            <h2 className="offers-title">Coupon codes</h2>
            <p className="offers-note">Type the code in the booking form. One code per booking.</p>
          </div>
          <div className="coupon-list">
            {Object.entries(COUPONS).map(([code, percent]) => (
              <div className="coupon" key={code}>
                <span className="coupon-code">{code}</span>
                <span className="coupon-off">{percent}% off any service</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Price list, like the rate card on the parlour wall ===== */}
      <section className="container py-5">
        <h2 className="section-title">Price list</h2>
        <p className="section-sub">Starting price for each section. Tap a section to see all its services.</p>

        <div className="rate-card">
          {CATEGORIES.map((cat) => {
            const items = list.filter((s) => s.category === cat);
            const from = items.length > 0 ? Math.min(...items.map((s) => s.price)) : null; // lowest price, for display
            return (
              <Link to={`/services?category=${encodeURIComponent(cat)}`} className="rate-row" key={cat}>
                <span className="rate-name">{cat}</span>
                <span className="rate-dots"></span>
                <span className="rate-price">{from !== null ? `from ${formatPrice(from)}` : "–"}</span>
                <span className="rate-count">
                  {items.length} {items.length === 1 ? "service" : "services"}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ===== Top rated services ===== */}
      <section className="band py-5">
        <div className="container">
          <div className="section-head-row">
            <div>
              <h2 className="section-title">Top rated</h2>
              <p className="section-sub mb-0">Rated by our clients after their visit.</p>
            </div>
            <Link to="/services" className="more-link">
              See all services
            </Link>
          </div>

          {loading && <Loader text="Loading services..." />}
          {error && <div className="alert alert-danger">{error}</div>}

          <div className="row g-4">
            {popular.map((service) => (
              <div className="col-sm-6 col-lg-3" key={service.id}>
                <ServiceCard
                  service={service}
                  isWished={wishlist.includes(service.id)}
                  onToggleWish={toggleWish}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== Gallery: photos of the parlour ===== */}
      <section className="container py-5">
        <h2 className="section-title">Inside the parlour</h2>
        <p className="section-sub">
          Our parlour on the 2nd floor, with separate corners for hair, nails and bridal makeup.
        </p>
        <div className="gallery">
          {GALLERY.map((photo) => (
            <figure className="gallery-item" key={photo.src}>
              <img src={photo.src} alt={photo.alt} width="900" height="675" loading="lazy" />
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ===== Bridal packages ===== */}
      <section className="container py-5">
        <h2 className="section-title">Bridal packages</h2>
        <p className="section-sub">
          Hindu, Christian and Muslim bridal looks. Book the trial at least two weeks before the
          wedding.
        </p>
        <div className="row g-4">
          {BRIDAL_PACKAGES.map((pkg) => (
            <div className="col-md-4" key={pkg.name}>
              <div className="package">
                <p className="package-when">{pkg.when}</p>
                <h3 className="package-name">{pkg.name}</h3>
                <ul className="package-list">
                  {pkg.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <Link to={pkg.link} className="package-link">
                  {pkg.linkText}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== How booking works ===== */}
      <section className="band py-5">
        <div className="container">
          <h2 className="section-title">How booking works</h2>
          <ol className="steps">
            <li className="step">
              <span className="step-no">1</span>
              <h3 className="step-title">Choose a service</h3>
              <p>Every service shows its price and how long it takes.</p>
            </li>
            <li className="step">
              <span className="step-no">2</span>
              <h3 className="step-title">Pick a stylist and a free time</h3>
              <p>Times that clash with another booking are blocked, so nobody is double-booked.</p>
            </li>
            <li className="step">
              <span className="step-no">3</span>
              <h3 className="step-title">Come in and pay at the parlour</h3>
              <p>We confirm your booking. Follow it or cancel it from My Appointments.</p>
            </li>
          </ol>
          <p className="steps-note">Running late? Call us on +91 90000 00000.</p>
        </div>
      </section>

      {/* ===== Team ===== */}
      {stylists.length > 0 && (
        <section className="container py-5">
          <h2 className="section-title">Meet the team</h2>
          <p className="section-sub">Ask for your stylist by name when you book.</p>
          <div className="row g-3">
            {stylists.map((st) => (
              <div className="col-sm-6 col-lg-3" key={st.id}>
                <div className="team-card">
                  <span className="avatar">{st.name.charAt(0)}</span>
                  <div>
                    <h3 className="team-name">{st.name}</h3>
                    <p className="team-role">
                      {st.role} · {st.experience} yrs
                    </p>
                    <p className="team-skills">{st.specialties.join(", ")}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default Home;
