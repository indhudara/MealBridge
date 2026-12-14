import { useEffect, useState } from "react";
import { getDonorDashboard } from "../services/dashboardService";
import { Link } from "react-router-dom";
import "./DonorDashboard.css";

function DonorDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await getDonorDashboard();
        setDashboard(data);
      } catch (err) {
        setError(err.message || "Unable to load dashboard.");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading)
    return <div className="donor-loading">Loading your dashboard...</div>;

  if (error) return <p className="dashboard-error">{error}</p>;
  if (!dashboard) return null;

  const {
    summary,
    weekly_chart = [],
    status_breakdown = [],
    category_breakdown = [],
    top_ngos = [],
  } = dashboard;

  const maxValue = Math.max(
    ...weekly_chart.flatMap((day) => [
      day.listings || 0,
      day.rescues || 0,
    ]),
    1
  );

  const statusTotal = status_breakdown.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const categoryTotal = category_breakdown.reduce(
    (sum, item) => sum + item.count,
    0
  );

  const colors = [
    "#16845c",
    "#e6a23c",
    "#568ac5",
    "#9871c8",
    "#e47777",
  ];

  return (
    <main className="donor-dashboard">

      {/* HEADER */}
      <header className="dd-header">
        <div>
          <span className="dd-eyebrow">DONOR WORKSPACE</span>
          <h1>Welcome to your Dashboard</h1>
          <p>Here's an overview of your food donations and impact.</p>
        </div>

        <Link to="/donor/listings" className="dd-primary-btn">
          <span>＋</span> Manage Donations
        </Link>
      </header>

      {/* OVERVIEW CARDS */}
      <section className="dd-stats">

        <article className="dd-stat">
          <div className="dd-stat-icon green">♧</div>
          <div>
            <span>Total Donations</span>
            <h2>{summary.total_listings}</h2>
            <small>All time contributions</small>
          </div>
        </article>
        <article className="dd-stat">
  <div className="dd-stat-icon blue">◉</div>
  <div>
    <span>Active Donations</span>
    <h2>{summary.active_listings}</h2>
    <small>Currently available</small>
  </div>
</article>

<article className="dd-stat">
  <div className="dd-stat-icon orange">♡</div>
  <div>
    <span>Claimed Donations</span>
    <h2>{summary.claimed_listings}</h2>
    <small>Waiting for pickup</small>
  </div>
</article>

<article className="dd-stat">
  <div className="dd-stat-icon purple">↗</div>
  <div>
    <span>Picked Up</span>
    <h2>{summary.picked_up_listings}</h2>
    <small>Collected by NGOs</small>
  </div>
</article>

<article className="dd-stat">
  <div className="dd-stat-icon green">✓</div>
  <div>
    <span>Distributed</span>
    <h2>{summary.distributed_listings}</h2>
    <small>Successfully distributed</small>
  </div>
</article>

<article className="dd-stat">
  <div className="dd-stat-icon orange">⌛</div>
  <div>
    <span>Expired Donations</span>
    <h2>{summary.expired_unclaimed_listings}</h2>
    <small>Unclaimed expired food</small>
  </div>
</article>

        <article className="dd-stat">
          <div className="dd-stat-icon orange">♡</div>
          <div>
            <span>Food Rescued</span>
            <h2>
              {summary.total_rescued_weight_kg}
              <small> kg</small>
            </h2>
            <small>Total rescued weight</small>
          </div>
        </article>

        <article className="dd-stat">
          <div className="dd-stat-icon blue">◷</div>
          <div>
            <span>Average Claim Time</span>
            <h2>
              {summary.average_minutes_to_claim}
              <small> min</small>
            </h2>
            <small>Average response time</small>
          </div>
        </article>

        <article className="dd-stat">
          <div className="dd-stat-icon purple">✓</div>
          <div>
            <span>Waste Rate</span>
            <h2>
              {summary.waste_rate_percent}
              <small>%</small>
            </h2>
            <small>Unclaimed food waste</small>
          </div>
        </article>

      </section>

      {/* ACTIVITY AND STATUS */}
      <section className="dd-main-grid">

        {/* WEEKLY ACTIVITY */}
        <div className="dd-panel dd-activity-panel">

          <div className="dd-panel-heading">
            <div>
              <h2>Weekly Activity</h2>
              <p>Your donation activity over the last 7 days</p>
            </div>

            <span className="dd-period">Last 7 days</span>
          </div>

          <div className="dd-legend">
            <span className="dd-listing-dot">Listings</span>
            <span className="dd-rescue-dot">Rescues</span>
          </div>

          {weekly_chart.length === 0 ? (
            <p className="dd-empty">No activity data available.</p>
          ) : (
            <div className="dd-chart">
              {weekly_chart.map((day) => (
                <div className="dd-chart-day" key={day.date}>

                  <div className="dd-bars">
                    <div
                      className="dd-bar dd-bar-listing"
                      style={{
                        height: `${Math.max(
                          ((day.listings || 0) / maxValue) * 115,
                          3
                        )}px`,
                      }}
                      title={`Listings: ${day.listings}`}
                    />

                    <div
                      className="dd-bar dd-bar-rescue"
                      style={{
                        height: `${Math.max(
                          ((day.rescues || 0) / maxValue) * 115,
                          3
                        )}px`,
                      }}
                      title={`Rescues: ${day.rescues}`}
                    />
                  </div>

                  <span>
                    {new Date(day.date).toLocaleDateString("en-IN", {
                      weekday: "short",
                    })}
                  </span>

                </div>
              ))}
            </div>
          )}
        </div>

        {/* DONATION STATUS */}
        <div className="dd-panel">

          <div className="dd-panel-heading">
            <div>
              <h2>Donation Status</h2>
              <p>How your donations are progressing</p>
            </div>
          </div>

          <div className="dd-status-total">
            <strong>{statusTotal}</strong>
            <span>Total listings tracked</span>
          </div>

          <div className="dd-status-list">
            {status_breakdown.map((item, index) => (
              <div className="dd-status-item" key={item.status}>

                <div className="dd-status-info">
                  <span>
                    <i
                      style={{
                        background: colors[index % colors.length],
                      }}
                    />
                    {item.label}
                  </span>

                  <strong>{item.count}</strong>
                </div>

                <div className="dd-progress">
                  <div
                    style={{
                      width: `${
                        statusTotal
                          ? (item.count / statusTotal) * 100
                          : 0
                      }%`,
                      background: colors[index % colors.length],
                    }}
                  />
                </div>

              </div>
            ))}
          </div>
        </div>

      </section>

      {/* CATEGORIES AND NGO PARTNERS */}
      <section className="dd-bottom-grid">

        {/* FOOD CATEGORIES */}
        <div className="dd-panel">

          <div className="dd-panel-heading">
            <div>
              <h2>Food Categories</h2>
              <p>What you have contributed</p>
            </div>

            <span className="dd-count">{categoryTotal} donations</span>
          </div>

          <div className="dd-category-list">
            {category_breakdown.map((item, index) => (
              <div className="dd-category-item" key={item.category}>

                <div className="dd-category-info">
                  <span>{item.category}</span>
                  <strong>{item.count}</strong>
                </div>

                <div className="dd-progress">
                  <div
                    style={{
                      width: `${
                        categoryTotal
                          ? (item.count / categoryTotal) * 100
                          : 0
                      }%`,
                      background: colors[index % colors.length],
                    }}
                  />
                </div>

              </div>
            ))}
          </div>

        </div>

        {/* NGO PARTNERS */}
        <div className="dd-panel">

          <div className="dd-panel-heading">
            <div>
              <h2>NGO Partners</h2>
              <p>Organizations helping your donations reach people</p>
            </div>
          </div>

          {top_ngos.length === 0 ? (
            <p className="dd-empty">Your NGO partners will appear here.</p>
          ) : (
            <div className="dd-ngo-list">
              {top_ngos.map((ngo, index) => (
                <div
                  className="dd-ngo-item"
                  key={`${ngo.ngo__username}-${index}`}
                >

                  <div className="dd-ngo-avatar">
                    {ngo.ngo__username?.charAt(0).toUpperCase()}
                  </div>

                  <div className="dd-ngo-info">
                    <strong>{ngo.ngo__username}</strong>
                    <span>{ngo.total_rescues} successful rescues</span>
                  </div>

                  <div className="dd-ngo-people">
                    <strong>{ngo.people_fed}</strong>
                    <span>People fed</span>
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>

      </section>

      <div className="dd-footer-note">
        <span>🌱</span>
        Every donation makes a difference. Thank you for being part of MealBridge.
      </div>

    </main>
  );
}

export default DonorDashboard;