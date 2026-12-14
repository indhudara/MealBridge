import { useEffect, useState } from "react";
import { getNGODashboard } from "../services/dashboardService";
import { getNGORating } from "../services/ratingService";
import { useAuth } from "../context/AuthContext";
import "./NGODashboard.css";

const AREAS_PREVIEW = 5;

function NGODashboard() {
  const { user } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [rating, setRating] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAllAreas, setShowAllAreas] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardData, ratingData] = await Promise.all([
        getNGODashboard(),
        getNGORating(user.id),
      ]);

      setDashboard(dashboardData);
      setRating(ratingData);
    } catch (err) {
      setError(err.message || "Unable to load NGO dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (loading) {
    return (
      <div className="ngo-message" role="status">
        <div className="ngo-spinner" />
        <p>Loading your dashboard…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="ngo-message" role="alert">
        <p className="dashboard-error">{error}</p>
        <button type="button" onClick={fetchData}>Try again</button>
      </div>
    );
  }

  if (!dashboard) return null;

  const { summary, weekly_chart, status_breakdown, rescues_by_area } = dashboard;

  // The server prints these. React only lays them out.
  const tiles = [
    ["Total claims", summary.total_claims],
    ["Active claims", summary.active_claims],
    ["Picked up", summary.picked_up_claims],
    ["Distributed", summary.distributed_claims],
    ["Released claims", summary.released_claims],
    ["People fed", summary.total_people_fed],
    ["Collected this month", `${summary.kg_collected_this_month} kg`],
    ["Completion rate", `${summary.completion_rate_percent}%`],
  ];

  const totalRatings = rating?.total_ratings ?? 0;

  const maxRescues = Math.max(...weekly_chart.map((d) => d.rescues), 1);
  const maxPeople = Math.max(...weekly_chart.map((d) => d.people_fed), 1);
  const BAR_AREA = 130; // px

  const totalStatus = Math.max(
    status_breakdown.reduce((sum, item) => sum + item.count, 0),
    1
  );

  const visibleAreas = showAllAreas
    ? rescues_by_area
    : rescues_by_area.slice(0, AREAS_PREVIEW);

  return (
    <div className="ngo-dashboard">
      <header className="dashboard-header">
        <div>
          <h1>NGO dashboard</h1>
          <p>Track your food collections and community impact.</p>
        </div>

        <div className="ngo-rating-badge" aria-label="Your rating">
          {totalRatings > 0 ? (
            <>
              <span className="rating-star" aria-hidden="true">★</span>
              <strong>{rating.average_rating}</strong>
              <span className="rating-count">
                / 5 · {totalRatings} {totalRatings === 1 ? "rating" : "ratings"}
              </span>
            </>
          ) : (
            <span className="rating-count">No ratings yet</span>
          )}
        </div>
      </header>

      <section className="ngo-stats-grid" aria-label="Summary">
        {tiles.map(([label, value]) => (
          <div className="ngo-stat-card" key={label}>
            <p>{label}</p>
            <h2>{value}</h2>
          </div>
        ))}
      </section>

      <section className="ngo-dashboard-section">
        <div className="ngo-section-head">
          <h2>Last 7 days</h2>

          <div className="ngo-chart-legend">
            <span>Rescues</span>
            <span>People fed</span>
          </div>
        </div>

        <div className="ngo-weekly-chart">
          {weekly_chart.map((day) => (
            <div className="ngo-chart-day" key={day.date}>
              <div className="ngo-chart-bars" style={{ height: BAR_AREA + 20 }}>
                <div className="ngo-bar-col">
                  <em>{day.rescues}</em>
                  <div
                    className="ngo-chart-bar rescues-bar"
                    style={{ height: `${(day.rescues / maxRescues) * BAR_AREA}px` }}
                    title={`Rescues: ${day.rescues}`}
                  />
                </div>
                <div className="ngo-bar-col">
                  <em>{day.people_fed}</em>
                  <div
                    className="ngo-chart-bar people-bar"
                    style={{ height: `${(day.people_fed / maxPeople) * BAR_AREA}px` }}
                    title={`People fed: ${day.people_fed}`}
                  />
                </div>
              </div>

              <span>
                {new Date(day.date).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                })}
              </span>
            </div>
          ))}
        </div>

        <p className="ngo-chart-note">
          Each series is scaled to its own highest day, so compare the numbers above the
          bars, not the heights across colours.
        </p>
      </section>

      <div className="ngo-dashboard-columns">
        <section className="ngo-dashboard-section">
          <h2>Claim status</h2>

          {status_breakdown.map((item) => (
            <div className="ngo-status-row" key={item.status}>
              <div className="ngo-status-top">
                <span>{item.label}</span>
                <strong>{item.count}</strong>
              </div>
              <div className="ngo-status-track" aria-hidden="true">
                <div
                  className={`ngo-status-fill fill-${item.status}`}
                  style={{ width: `${(item.count / totalStatus) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </section>

        <section className="ngo-dashboard-section">
          <div className="ngo-section-head">
            <h2>Rescues by area</h2>
            {rescues_by_area.length > AREAS_PREVIEW && (
              <button
                type="button"
                className="ngo-toggle"
                onClick={() => setShowAllAreas((v) => !v)}
              >
                {showAllAreas ? "Show top 5" : `Show all ${rescues_by_area.length}`}
              </button>
            )}
          </div>

          {rescues_by_area.length === 0 ? (
            <p className="ngo-empty">
              No completed rescues yet. Areas appear here after your first distribution.
            </p>
          ) : (
            visibleAreas.map((area) => (
              <div className="ngo-area-row" key={area.area}>
                <div>
                  <h3>{area.area}</h3>
                  <span>
                    {area.total_rescues} rescues · {area.people_fed} people fed
                  </span>
                </div>
                <strong>{area.weight_kg} kg</strong>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}

export default NGODashboard;
