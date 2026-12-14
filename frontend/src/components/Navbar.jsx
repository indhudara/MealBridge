import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Navbar.css";

function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);

  const isNGO = user?.user_type === "ngo";
  const isDonor = user?.user_type === "donor";

  useEffect(() => {
  setMenuOpen(false);

  if (location.pathname === "/home" && location.hash === "#how-to-donate") {
    setTimeout(() => {
      document.getElementById("how-to-donate")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }
}, [location.pathname, location.hash]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      setMenuOpen(false);
      navigate("/login");
    }
  };

  const navLinkClass = ({ isActive }) =>
    `nav-link ${isActive ? "active" : ""}`;

  

  return (
    <header className="navbar">
      <div className="navbar-container">

        <Link to="/home" className="navbar-brand">
          <span className="brand-icon">M</span>
          <span>Meal<span>Bridge</span></span>
        </Link>

        <button
          className="menu-toggle"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <nav className={`navbar-menu ${menuOpen ? "menu-open" : ""}`}>

          <div className="navbar-links">
            <Link to="/home#how-to-donate" className="nav-link">
  How to Donate
</Link>

            {isAuthenticated ? (
              <>
                {isNGO && (
                  <>
                    <NavLink to="/ngo" className={navLinkClass}>
                      Dashboard
                    </NavLink>

                    <NavLink to="/listings" className={navLinkClass}>
                      Browse Food
                    </NavLink>

                    <NavLink to="/claims" className={navLinkClass}>
                      My Claims
                    </NavLink>
                  </>
                )}

                {isDonor && (
                  <>
                    <NavLink to="/donor" className={navLinkClass}>
                      Dashboard
                    </NavLink>

                    <NavLink to="/post" className={navLinkClass}>
                      Post Food
                    </NavLink>

                    <NavLink to="/donor/listings" className={navLinkClass}>
                      My Listings
                    </NavLink>

                    <NavLink to="/listings" className={navLinkClass}>
                      Browse Food
                    </NavLink>
                  </>
                )}
              </>
            ) : (
              <NavLink to="/listings" className={navLinkClass}>
                Browse Food
              </NavLink>
            )}

          </div>

          <div className="navbar-actions">

            {isAuthenticated ? (
              <>
                <Link to="/profile" className="profile-link">
                  <span className="profile-avatar">
                    {user?.username?.charAt(0).toUpperCase()}
                  </span>

                  <span className="profile-info">
                    <strong>{user?.username}</strong>
                    <small>{isNGO ? "NGO Account" : "Donor Account"}</small>
                  </span>
                </Link>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="login-link">
                  Login
                </Link>

                <Link to="/register" className="register-link">
                  Get Started
                </Link>
              </>
            )}

          </div>

        </nav>
      </div>
    </header>
  );
}

export default Navbar;