import { Navigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./ProtectedRoute.css";

const homeFor = (type) => (type === "donor" ? "/donor" : "/ngo");

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  // Token present but user not fetched yet: wait, do not flash "denied".
  if (loading || (isAuthenticated && !user)) {
    return (
      <div className="route-message" role="status">
        <p>Loading…</p>
      </div>
    );
  }

  // 401: "I do not know who you are" -> login, remembering where they were going.
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // 403: "I know who you are, and no" -> never send to login (that would bounce forever).
  if (allowedRoles && !allowedRoles.includes(user.user_type)) {
    return (
      <div className="route-message" role="alert">
        <h2>This page is not for your account type</h2>
        <p>
          You are signed in as {user.user_type === "donor" ? "a donor" : "an NGO"}.
        </p>
        <Link to={homeFor(user.user_type)}>Go to my dashboard</Link>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
