import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

const homeFor = (userType) => {
  if (userType === "donor") return "/donor";
  if (userType === "ngo") return "/listings";
  return "/listings";
};

const getRequiredRole = (path) => {
  if (
    path === "/ngo" ||
    path === "/claims" ||
    path.startsWith("/claims/")
  ) {
    return "ngo";
  }

  if (
    path === "/donor" ||
    path === "/post" ||
    path === "/donor/listings" ||
    path.startsWith("/donor/listings/")
  ) {
    return "donor";
  }

  return null;
};

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from;

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const loggedInUser = await login(formData);

      const requiredRole = from ? getRequiredRole(from) : null;

      const destination =
        from &&
        from !== "/profile" &&
        (!requiredRole || requiredRole === loggedInUser.user_type)
          ? from
          : homeFor(loggedInUser.user_type);

      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome Back</h1>
        <p>Login to your MealBridge account</p>

        {from && !error && (
          <div className="auth-notice">
            Please log in to continue.
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <label htmlFor="username">Username</label>

        <input
          id="username"
          type="text"
          name="username"
          autoComplete="username"
          value={formData.username}
          onChange={handleChange}
          placeholder="Enter username"
          required
        />

        <label htmlFor="password">Password</label>

        <input
          id="password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter password"
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>

        <p className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </form>
    </div>
  );
}

export default Login;