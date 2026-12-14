import { useState } from "react";
import { Link, useNavigate ,useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

function Register() {
  const [searchParams] = useSearchParams();

const selectedRole = searchParams.get("user_type");

const initialRole = ["donor", "ngo"].includes(selectedRole)
  ? selectedRole
  : "donor";
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    user_type: initialRole,
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
  await register(formData);

  setSuccess("Account created successfully! Please login.");

  setTimeout(() => {
    navigate("/login");
  }, 500);

} catch (err) {
      const data = err.data;

      if (data && typeof data === "object") {
        const messages = Object.values(data)
          .flat()
          .join(" ");

        setError(messages || err.message);
      } else {
        setError(err.message || "Registration failed");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create Account</h1>
        <p>Join MealBridge and help reduce food waste</p>

        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}

        <label>Username</label>
        <input
          type="text"
          name="username"
          value={formData.username}
          onChange={handleChange}
          placeholder="Enter username"
          required
        />

        <label>Email</label>
        <input
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="Enter email"
          required
        />

        <label>Password</label>
        <input
          type="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Create password"
          required
        />

        <label>Register As</label>
        <select
          name="user_type"
          value={formData.user_type}
          onChange={handleChange}
        >
          <option value="donor">Donor</option>
          <option value="ngo">NGO</option>
        </select>

        <button type="submit" disabled={loading}>
          {loading ? "Creating Account..." : "Register"}
        </button>

        <p className="auth-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}

export default Register;