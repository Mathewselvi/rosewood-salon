import { Link } from "react-router-dom";
import { OPEN_TIME, CLOSE_TIME, formatTime, whatsappLink } from "../utils/helpers";

const Footer = () => {
  return (
    <footer className="site-footer mt-5">
      <div className="container py-5">
        {/* CSS Grid in index.css: 3 columns on big screens, 1 column on phones */}
        <div className="footer-grid">
          <div>
            <p className="footer-brand">Rosewood</p>
            <p className="footer-text">
              A ladies-only beauty parlour on Seaport–Airport Road, Kakkanad. Hair, skin, nails and
              bridal makeup by a small team of stylists.
            </p>
          </div>

          <div>
            <h2 className="footer-label">Visit</h2>
            <address className="footer-text mb-2">
              2nd Floor, Seaport–Airport Road
              <br />
              Kakkanad, Kochi 682030
            </address>
            <p className="footer-text mb-2">
              Open daily {formatTime(OPEN_TIME)} – {formatTime(CLOSE_TIME)}
            </p>
            <p className="footer-text mb-0">+91 90000 00000</p>
          </div>

          <div>
            <h2 className="footer-label">Book</h2>
            <ul className="footer-links">
              <li>
                <Link to="/services">All services</Link>
              </li>
              <li>
                <Link to="/services?category=Makeup">Bridal & party makeup</Link>
              </li>
              <li>
                <Link to="/my-bookings">My appointments</Link>
              </li>
              <li>
                <a href={whatsappLink("Hi Rosewood, I have a question.")} target="_blank" rel="noreferrer">
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p className="footer-copy">
          © {new Date().getFullYear()} Rosewood Beauty Studio · College project made with React and
          JSON Server
        </p>
      </div>
    </footer>
  );
};

export default Footer;
