
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getNGORating } from "../services/ratingService";
import { FaUserCircle, FaEnvelope, FaUserTag, FaShieldAlt, FaStar, FaSignOutAlt } from "react-icons/fa";
import "./Profile.css";

function Profile() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const [rating, setRating] = useState(null);

  useEffect(() => {
    if (user?.user_type === "ngo") {
      getNGORating(user.id)
        .then(setRating)
        .catch((err) => console.error("Rating error:", err));
    }
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (loading) return <p className="profile-loading">Loading profile...</p>;
  if (!user) return <p className="profile-loading">Unable to load profile.</p>;

  return (
    <div className="profile-page">
      <div className="profile-container">

        <div className="profile-header">
          <div>
            <span className="profile-eyebrow">ACCOUNT SETTINGS</span>
            <h1>My Profile</h1>
            <p>Manage your MealBridge account information.</p>
          </div>
          <span className="profile-role-badge">
            {user.user_type === "ngo" ? "NGO Account" : "Donor Account"}
          </span>
        </div>

        <div className="profile-main-card">

          <div className="profile-user-header">
            <div className="profile-avatar">
              <FaUserCircle />
            </div>

            <div>
              <h2>{user.username}</h2>
              <p>{user.user_type === "ngo" ? "NGO Member" : "Food Donor"}</p>
            </div>
          </div>

          <div className="profile-divider"></div>

          <div className="profile-details">
            <div className="profile-detail-item">
              <div className="profile-detail-icon">
                <FaUserCircle />
              </div>
              <div>
                <span>Username</span>
                <h3>{user.username}</h3>
              </div>
            </div>

            <div className="profile-detail-item">
              <div className="profile-detail-icon">
                <FaEnvelope />
              </div>
              <div>
                <span>Email Address</span>
                <h3>{user.email}</h3>
              </div>
            </div>

            <div className="profile-detail-item">
              <div className="profile-detail-icon">
                <FaUserTag />
              </div>
              <div>
                <span>Account Role</span>
                <h3>{user.user_type.toUpperCase()}</h3>
              </div>
            </div>

            {user.user_type === "ngo" && (
  <div className="profile-detail-item">
    <div className="profile-detail-icon">
      <FaShieldAlt />
    </div>
    <div>
      <span>License Status</span>
      <h3 className={user.is_licensed ? "licensed" : "not-licensed"}>
        {user.is_licensed ? "Licensed" : "Not Licensed"}
      </h3>
    </div>
  </div>
)}
          </div>

          {user.user_type === "ngo" && (
            <>
              <div className="profile-divider"></div>

              <div className="profile-rating">
                <div className="profile-rating-icon">
                  <FaStar />
                </div>

                <div>
                  <span>NGO PERFORMANCE</span>
                  <h3>Community Rating</h3>

                  {rating ? (
                    <div className="profile-rating-value">
                      <strong>{rating.average_rating} / 5</strong>
                      <span>{rating.total_ratings} Ratings</span>
                    </div>
                  ) : (
                    <p>Loading rating...</p>
                  )}
                </div>
              </div>
            </>
          )}

          <div className="profile-footer">
            <div>
              <h3>Want to leave MealBridge?</h3>
              <p>You can securely sign out of your account.</p>
            </div>

            <button className="profile-logout-btn" onClick={handleLogout}>
              <FaSignOutAlt />
              Logout
            </button>
          </div>

        </div>

        <p className="profile-bottom-text">
          Together, we make every meal count. 💚
        </p>

      </div>
    </div>
  );
}

export default Profile;
