import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Home.css";

function Home() {
  const { user, isAuthenticated } = useAuth();

  const getPrimaryLink = () => {
    if (!isAuthenticated) return "/register";
    if (user?.user_type === "donor") return "/post";
    if (user?.user_type === "ngo") return "/listings";
    return "/listings";
  };

  const getPrimaryText = () => {
    if (!isAuthenticated) return "Get Started";
    if (user?.user_type === "donor") return "Donate Food";
    if (user?.user_type === "ngo") return "Find Food";
    return "Browse Food";
  };

  return (
    <main className="home-page">

      {/* Hero Section */}
      <section className="home-hero">
        <div className="hero-content">
          <span className="hero-tag">
            FOOD RESCUE · COMMUNITY · IMPACT
          </span>

          <h1>
            Good Food Deserves
            <span> A Better Destination.</span>
          </h1>

          <p>
            Connecting surplus food with communities in need.
            Together, we can reduce food waste and make every meal count.
          </p>

          <div className="hero-buttons">
            <Link to={getPrimaryLink()} className="hero-primary-btn">
              {getPrimaryText()} →
            </Link>

            <Link to="/listings" className="hero-secondary-btn">
              Explore Food
            </Link>
          </div>

          <div className="hero-note">
            Making surplus food meaningful, one meal at a time.
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1000"
            alt="Freshly prepared food"
          />

          <div className="hero-image-caption">
            <span>Less waste.</span>
            <strong>More meals. More hope.</strong>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="how-section">
        <div className="section-heading">
          <span>HOW MEALBRIDGE WORKS</span>
          <h2>Small Actions. Meaningful Impact.</h2>
          <p>
            A simple connection between people who have food
            and communities that need it.
          </p>
        </div>

        <div className="how-grid">
          <div className="how-card">
            <span className="step-number">01</span>
            <h3>Share Surplus Food</h3>
            <p>
              Restaurants, canteens and food donors list
              their available surplus food.
            </p>
          </div>

          <div className="how-card">
            <span className="step-number">02</span>
            <h3>Discover & Claim</h3>
            <p>
              NGOs find suitable food listings and claim
              available food for collection.
            </p>
          </div>

          <div className="how-card">
            <span className="step-number">03</span>
            <h3>Deliver With Care</h3>
            <p>
              Food is collected and distributed to people
              who need it.
            </p>
          </div>
        </div>
      </section>
      <section className="donate-guide-section" id="how-to-donate">
  <div className="section-heading">
    <span>FOR FOOD DONORS</span>
    <h2>How Can You Donate Food?</h2>
    <p>
      Have surplus food? Follow these simple steps to connect
      with NGOs and help people in need.
    </p>
  </div>

  <div className="donate-guide-grid">
    <div className="donate-guide-card">
      <span>01</span>
      <h3>Create an Account</h3>
      <p>Register on MealBridge and choose the Donor account type.</p>
    </div>

    <div className="donate-guide-card">
      <span>02</span>
      <h3>Post Surplus Food</h3>
      <p>Add food details, quantity, location and safe-to-consume time.</p>
    </div>

    <div className="donate-guide-card">
      <span>03</span>
      <h3>Connect with NGOs</h3>
      <p>NGOs discover your listing and claim suitable food.</p>
    </div>

    <div className="donate-guide-card">
      <span>04</span>
      <h3>Hand Over Food</h3>
      <p>Verify the pickup code when the NGO volunteer collects the food.</p>
    </div>
  </div>
</section>
<section className="join-section">
  <div className="join-heading">
    <span>BE PART OF THE CHANGE</span>
    <h2>Together, We Can Make Every Meal Count.</h2>
    <p>Whether you have surplus food or want to help your community, there is a place for you at MealBridge.</p>
  </div>

  <div className="join-grid">
    <div className="join-card">
      <h3>Have Food to Donate?</h3>
      <p>
        Are you a restaurant, canteen or food provider?
        Share your surplus food and help reduce food waste.
      </p>
      <Link to="/register?user_type=donor" className="join-button">
        Join as a Donor →
      </Link>
    </div>

    <div className="join-card">
      <h3>Represent an NGO?</h3>
      <p>
        Connect with food donors, discover available food
        and collect meals for your community.
      </p>
      <Link to="/register?user_type=ngo" className="join-button">
        Join as an NGO →
      </Link>
    </div>
  </div>
</section>

      {/* Mission Section */}
      <section className="mission-section">
        <div>
          <span>OUR MISSION</span>
          <h2>
            Every meal matters.
            Every contribution counts.
          </h2>
        </div>

        <Link to="/listings" className="mission-button">
          Explore Available Food →
        </Link>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <h3>MealBridge</h3>
        <p>Bridging surplus food with those who need it.</p>
        <span>© 2026 MealBridge. Together against food waste.</span>
      </footer>

    </main>
  );
}

export default Home;