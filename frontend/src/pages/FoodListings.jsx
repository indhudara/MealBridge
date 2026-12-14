import { useEffect, useState } from "react";
import {
  getListings,
  getAreas,
  getExpiringListings,
} from "../services/listingService";
import "./FoodListings.css";
import { Link, useLocation } from "react-router-dom";

const INITIAL_FILTERS = {
  search: "",
  category: "",
  area: "",
  food_type: "",
  source_name: "",
  min_portions: "",
  ordering: "safe_until",
  is_restricted: "",
};

const PAGE_SIZE = 5;

const isStillSafe = (listing, now) =>
  new Date(listing.safe_until).getTime() > now;

function Countdown({ safeUntil, now }) {
  const minutes = Math.max(
    0,
    Math.floor((new Date(safeUntil).getTime() - now) / 60000)
  );

  const hours = Math.floor(minutes / 60);
  const text =
    hours > 0 ? `${hours} h ${minutes % 60} m` : `${minutes} m`;

  return (
    <span className={`countdown ${minutes < 60 ? "urgent" : "soon"}`}>
      {text} left
    </span>
  );
}

function ListingCard({ listing, now }) {
  return (
    <article className="listing-card">
      <div className="listing-media">
        <img
          src={listing.imageUrl}
          alt={listing.title}
          className="listing-image"
        />

        <Countdown safeUntil={listing.safe_until} now={now} />
      </div>

      <div className="listing-content">
        <h2>{listing.title}</h2>

        <p className="source">{listing.source_name}</p>

        <div className="chips">
          <span className="chip">{listing.category}</span>
          <span className="chip">{listing.food_type}</span>
        </div>

        <dl className="facts">
          <div>
            <dt>Area</dt>
            <dd>{listing.area}</dd>
          </div>

          <div>
            <dt>Portions</dt>
            <dd>{listing.portions}</dd>
          </div>

          <div>
            <dt>Weight</dt>
            <dd>{Number(listing.estimated_weight_kg)} kg</dd>
          </div>
        </dl>

        <Link
          to={`/listings/${listing.id}`}
          className="view-details-btn"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

function FoodListings() {
  const notice = useLocation().state?.notice;

  const [listings, setListings] = useState([]);
  const [areas, setAreas] = useState([]);
  const [expiringListings, setExpiringListings] = useState([]);

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [now, setNow] = useState(Date.now());
  const [reloadKey, setReloadKey] = useState(0);
  const [pageSize, setPageSize] = useState(5);

  // Fetch food listings
  useEffect(() => {
    let ignore = false;

    const fetchListings = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getListings({
          ...filters,
          page,
          page_size: pageSize,
        });

        if (ignore) return;

        setListings(data.results || []);
        setPagination(data);
      } catch (err) {
        if (!ignore) {
          setError(err.message || "Unable to load food listings.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    fetchListings();

    return () => {
      ignore = true;
    };
  }, [filters, page,pageSize, reloadKey]);

  // Fetch areas and expiring listings
  useEffect(() => {
    getAreas()
      .then(setAreas)
      .catch((err) => console.error(err));

    getExpiringListings()
      .then(setExpiringListings)
      .catch((err) => console.error(err));
  }, [reloadKey]);

  // Update countdown every 30 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  const expiredIds = [...listings, ...expiringListings]
    .filter((listing) => !isStillSafe(listing, now))
    .map((listing) => listing.id)
    .join(",");

  useEffect(() => {
    if (expiredIds) {
      setReloadKey((key) => key + 1);
    }
  }, [expiredIds]);

  const visibleListings = listings.filter((listing) =>
    isStillSafe(listing, now)
  );

  const activeExpiring = expiringListings.filter((listing) =>
    isStillSafe(listing, now)
  );

  const isFiltering = Object.entries(filters).some(
    ([name, value]) => name !== "ordering" && value.trim() !== ""
  );

  const handleChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });

    setPage(1);
  };

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  };

  return (
    <div className="listings-container">

      {/* PAGE HEADER */}
      <div className="listings-header">
        <h1>Available Food</h1>
        <p>
          Discover surplus food donations available in your area.
        </p>
      </div>

      {/* NOTIFICATION */}
      {notice && (
        <div className="results-bar" role="status">
          {notice}
        </div>
      )}

      {/* EXPIRING SOON */}
      {activeExpiring.length > 0 && (
        <section className="expiring-section">

          <div className="expiring-heading">
            <h2>⌛ Expiring Soon</h2>
            <p>Claim available food before it expires.</p>
          </div>

          <div className="expiring-strip">
            {activeExpiring.map((listing) => (
              <Link
                to={`/listings/${listing.id}`}
                className="expiring-card"
                key={listing.id}
              >
                <img
  src={listing.imageUrl || listing.image_url}
  alt={listing.title}
  onError={(e) => {
    e.currentTarget.style.display = "none";
  }}
/>

                <div className="expiring-info">
                  <h3>{listing.title}</h3>

                  <p>
                    {listing.area} · {listing.portions} portions
                  </p>

                  <Countdown
                    safeUntil={listing.safe_until}
                    now={now}
                  />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FILTERS */}
      <div className="filters-container">

        <input
          type="text"
          name="search"
          placeholder="Search food or source..."
          value={filters.search}
          onChange={handleChange}
        />

        <select
          name="category"
          value={filters.category}
          onChange={handleChange}
        >
          <option value="">All categories</option>
          <option value="Prepared Meals">Prepared Meals</option>
          <option value="Packaged Food">Packaged Food</option>
          <option value="Fresh Produce">Fresh Produce</option>
          <option value="Grains & Staples">Grains & Staples</option>
          <option value="Bakery">Bakery</option>
        </select>

        <select
          name="area"
          value={filters.area}
          onChange={handleChange}
        >
          <option value="">All areas</option>

          {areas.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>

        <select
          name="food_type"
          value={filters.food_type}
          onChange={handleChange}
        >
          <option value="">All food types</option>
          <option value="Veg">Veg</option>
          <option value="Non-Veg">Non-Veg</option>
          <option value="Jain">Jain</option>
        </select>

        <input
          type="number"
          name="min_portions"
          placeholder="Minimum portions"
          min="1"
          value={filters.min_portions}
          onChange={handleChange}
        />

        <select
          name="ordering"
          value={filters.ordering}
          onChange={handleChange}
        >
          <option value="safe_until">Soonest to expire</option>
          <option value="-safe_until">Expiring last</option>
          <option value="-created_at">Recently added</option>
          <option value="created_at">Oldest first</option>
          <option value="-portions">Most portions</option>
          <option value="portions">Fewest portions</option>
        </select>

        <input
          type="text"
          name="source_name"
          placeholder="Filter by source name"
          value={filters.source_name}
          onChange={handleChange}
        />

        <select
          name="is_restricted"
          value={filters.is_restricted}
          onChange={handleChange}
        >
          <option value="">All food access</option>
          <option value="false">Unrestricted food</option>
          <option value="true">Restricted food</option>
        </select>

        <select
  value={pageSize}
  onChange={(e) => {
    setPageSize(Number(e.target.value));
    setPage(1);
  }}
>
  <option value={5}>5 per page</option>
  <option value={10}>10 per page</option>
  <option value={15}>15 per page</option>
  <option value={20}>20 per page</option>
</select>

      
      </div>

      {/* RESULTS BAR */}
      {isFiltering && !loading && !error && (
        <div className="results-bar">
          <span>
            {pagination.count ?? listings.length} results found
          </span>

          <button type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading && (
        <p className="loading">Loading food listings...</p>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="error-message">
          <p>{error}</p>

          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Retry
          </button>
        </div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && visibleListings.length === 0 && (
        <p className="empty-message">
          No food listings found.
        </p>
      )}

      {/* FOOD CARDS */}
      {!loading && !error && visibleListings.length > 0 && (
        <div className="listings-grid">
          {visibleListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              now={now}
            />
          ))}
        </div>
      )}

      {/* PAGINATION */}
      {!loading && !error && visibleListings.length > 0 && (
        <div className="pagination">

          <button
            disabled={!pagination.previous}
            onClick={() => setPage((prev) => prev - 1)}
          >
            Previous
          </button>

          <span>
            Page {page}
            {pagination.total_pages
              ? ` of ${pagination.total_pages}`
              : ""}
          </span>

          <button
            disabled={!pagination.next}
            onClick={() => setPage((prev) => prev + 1)}
          >
            Next
          </button>

        </div>
      )}

    </div>
  );
}

export default FoodListings;