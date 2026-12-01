import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useDispatch } from "react-redux";
import { clearBookings } from "../redux/bookingSlice";
import { OPEN_TIME, CLOSE_TIME, formatTime } from "../utils/helpers";

const Navbar = () => {
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false); // mobile menu
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogout = () => {
    logout();
    dispatch(clearBookings()); // normal reducer action (not async)
    setOpen(false);
    navigate("/");
  };

  const closeMenu = () => setOpen(false);

  return (
    <>
      {/* Top info bar (hidden on phones by a media query in index.css) */}
      <div className="topbar">
        <div className="container">
          <p className="topbar-info">
            <span>Ladies only</span>
            <span>
              Open daily {formatTime(OPEN_TIME)} – {formatTime(CLOSE_TIME)}
            </span>
            <span>Seaport–Airport Road, Kakkanad</span>
          </p>
          <p className="topbar-phone">+91 90000 00000</p>
        </div>
      </div>

      <nav className="navbar navbar-expand-lg sticky-top site-nav">
        <div className="container">
          <Link className="navbar-brand brand" to="/" onClick={closeMenu}>
            Rosewood
            <small>Beauty Studio · Kakkanad</small>
          </Link>

          <button
            className="navbar-toggler"
            type="button"
            aria-label="Toggle menu"
            onClick={() => setOpen(!open)}
          >
            <span className="navbar-toggler-icon"></span>
          </button>

          <div className={`collapse navbar-collapse ${open ? "show" : ""}`}>
            <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-3">
              <li className="nav-item">
                <NavLink className="nav-link" to="/" end onClick={closeMenu}>
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/services" onClick={closeMenu}>
                  Services
                </NavLink>
              </li>

              {/* conditional rendering: only for logged-in users */}
              {user && (
                <li className="nav-item">
                  <NavLink className="nav-link" to="/my-bookings" onClick={closeMenu}>
                    My Appointments
                  </NavLink>
                </li>
              )}

              {/* only for admin */}
              {isAdmin && (
                <li className="nav-item">
                  <NavLink className="nav-link" to="/admin" onClick={closeMenu}>
                    Admin
                  </NavLink>
                </li>
              )}

              <li className="nav-item">
                <button className="btn btn-sm btn-theme" onClick={toggleTheme}>
                  {theme === "light" ? "Dark mode" : "Light mode"}
                </button>
              </li>

              {user ? (
                <li className="nav-item d-flex align-items-center gap-2 mt-2 mt-lg-0">
                  <span className="nav-hello">Hi, {user.name.split(" ")[0]}</span>
                  <button className="btn btn-sm btn-main" onClick={handleLogout}>
                    Logout
                  </button>
                </li>
              ) : (
                <li className="nav-item mt-2 mt-lg-0">
                  <Link className="btn btn-sm btn-main" to="/login" onClick={closeMenu}>
                    Login
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
