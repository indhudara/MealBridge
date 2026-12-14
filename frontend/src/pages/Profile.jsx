import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { getNGORating } from "../services/ratingService";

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

  if (loading) return <p>Loading profile...</p>;
  if (!user) return <p>Unable to load profile.</p>;

  return (
    <div>
      <h1>My Profile</h1>

      <p><strong>Username:</strong> {user.username}</p>
      <p><strong>Email:</strong> {user.email}</p>
      <p><strong>Role:</strong> {user.user_type}</p>

      <p>
        <strong>License Status:</strong>{" "}
        {user.is_licensed ? "Licensed" : "Not Licensed"}
      </p>

      {user.user_type === "ngo" && (
        <section>
          <h2>NGO Rating</h2>

          {rating ? (
            <>
              <h3>⭐ {rating.average_rating} / 5</h3>
              <p>{rating.total_ratings} Ratings</p>
            </>
          ) : (
            <p>Loading rating...</p>
          )}
        </section>
      )}

      <button onClick={handleLogout}>Logout</button>
    </div>
  );
}

export default Profile;