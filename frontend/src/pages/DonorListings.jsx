import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getMyListings, cancelListing } from "../services/listingService";
import "./DonorListings.css";
import { rateNGO,getNGORating } from "../services/claimService";


const PAGE_SIZE = 5; // matches the project spec (server page size is 5)
const PLACEHOLDER_IMAGE = "https://placehold.co/600x400?text=Food+Donation";

const filters = [
  { label: "All donations", value: "all" },
  { label: "Active", value: "listed" },
  { label: "Claimed", value: "claimed" },
  { label: "Picked up", value: "picked_up" },
  { label: "Distributed", value: "distributed" },
  { label: "Cancelled", value: "cancelled" },
  { label: "Expired", value: "expired" },
];

const statusLabels = {
  listed: "Active",
  claimed: "Claimed",
  picked_up: "Picked up",
  distributed: "Distributed",
  cancelled: "Cancelled",
  expired: "Expired", // spec: expired rows carry a "wasted" label
};

/* ---------- helpers (pure, outside the component) ---------- */

// "expired" is never stored. It is derived from the clock.
const getStatus = (listing) =>
  listing.status === "listed" && new Date(listing.safe_until) <= new Date()
    ? "expired"
    : listing.status;

const minutesLeft = (safeUntil) => {
  const ms = new Date(safeUntil).getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 60000));
};

const formatCountdown = (mins) => {
  if (mins <= 0) return "Expired";
  if (mins < 60) return `${mins} min left`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ${mins % 60} min left`;
  const days = Math.floor(hours / 24);
  return `${days} d ${hours % 24} h left`;
};

const countdownTone = (mins) => {
  if (mins < 120) return "countdown-urgent";
  if (mins < 24 * 60) return "countdown-soon";
  return "countdown-ok";
};

const formatDate = (date) => {
  if (!date) return "Not available";
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getImage = (listing) =>
  listing.imageUrl || listing.image_url || PLACEHOLDER_IMAGE;

/* ---------- component ---------- */

function DonorListings() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true); // first load
  const [refreshing, setRefreshing] = useState(false); // later loads
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState(""); // debounced value sent to the API
  const [activeFilter, setActiveFilter] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);

  const [stats, setStats] = useState({ total: 0, active: 0, claimed: 0, distributed: 0 });

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Forces a re-render every 30s so countdowns tick without calling the server.
  const [, setTick] = useState(0);

  const listingsGridRef = useRef(null);
  const shouldScrollRef = useRef(false);

  const [ratingTarget, setRatingTarget] = useState(null);
const [selectedRating, setSelectedRating] = useState(0);
const [ratingLoading, setRatingLoading] = useState(false);

const [ngoRatings, setNgoRatings] = useState({});
  /* ----- data loading ----- */

  const fetchListings = useCallback(async () => {
    try {
      setRefreshing(true);
      setError("");

      const params = { page: currentPage, page_size: PAGE_SIZE };
      if (activeFilter !== "all") params.status = activeFilter;
      if (search.trim()) params.search = search.trim();

      const data = await getMyListings(params);
      const count = data.count || 0;

      setListings(data.results || []);
      setTotalCount(count);
      // Prefer the server's total_pages; fall back to count / page size.
      setTotalPages(Math.max(data.total_pages || Math.ceil(count / PAGE_SIZE), 1));
      setHasNext(Boolean(data.next));
      setHasPrevious(Boolean(data.previous));
    } catch (err) {
      setError(err.message || "Unable to load your donations.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [currentPage, activeFilter, search]);

  // Account-wide numbers (not "this page" numbers): one tiny request per status.
  const fetchStats = useCallback(async () => {
    try {
      const countFor = async (status) => {
        const params = { page: 1, page_size: 1 };
        if (status) params.status = status;
        const data = await getMyListings(params);
        return data.count || 0;
      };
      const [total, active, claimed, distributed] = await Promise.all([
        countFor(null),
        countFor("listed"),
        countFor("claimed"),
        countFor("distributed"),
      ]);
      setStats({ total, active, claimed, distributed });
    } catch {
      /* stats are secondary; the list still works without them */
    }
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  useEffect(() => {
  let isMounted = true;

  const fetchNGORatings = async () => {
    const ngoIds = [
      ...new Set(
        listings
          .map((listing) => listing.claimer?.ngo_id)
          .filter(Boolean)
      ),
    ];

    try {
      const results = await Promise.all(
        ngoIds.map(async (id) => {
          const data = await getNGORating(id);
          return [id, data];
        })
      );

      if (isMounted) {
        setNgoRatings(Object.fromEntries(results));
      }
    } catch (err) {
      console.error("Unable to fetch NGO ratings:", err);
    }
  };

  if (listings.length > 0) {
  fetchNGORatings();
} else {
  setNgoRatings({});
}

  return () => {
    isMounted = false;
  };
}, [listings]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Debounce the search box: one request after typing pauses, not one per key.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch((prev) => {
        if (prev === searchInput) return prev;
        setCurrentPage(1);
        return searchInput;
      });
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Countdown ticker.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Scroll to the grid only after the user changed page (any page, including 1).
  useEffect(() => {
    if (!refreshing && shouldScrollRef.current) {
      shouldScrollRef.current = false;
      listingsGridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [refreshing]);

  // Auto-dismiss the toast.
  useEffect(() => {
    if (!toast) return undefined;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  /* ----- handlers ----- */

  const handleFilterChange = (value) => {
    setActiveFilter(value);
    setCurrentPage(1);
  };

  const changePage = (page) => {
    if (page < 1 || page > totalPages || page === currentPage) return;
    shouldScrollRef.current = true;
    setCurrentPage(page);
  };

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    try {
      setCancelLoading(true);
      await cancelListing(cancelTarget.id);
      setToast({ type: "success", message: "Donation cancelled." });
      setCancelTarget(null);
      await Promise.all([fetchListings(), fetchStats()]);
    } catch (err) {
      setCancelTarget(null);
      setToast({ type: "error", message: err.message || "Unable to cancel donation." });
    } finally {
      setCancelLoading(false);
    }
  };
  const submitRating = async () => {
  if (!ratingTarget || selectedRating < 1 || selectedRating > 5) return;

  try {
    setRatingLoading(true);

    await rateNGO(ratingTarget.claim_id, selectedRating);

    setListings((prev) =>
      prev.map((listing) =>
        listing.id === ratingTarget.listing_id
          ? {
              ...listing,
              claimer: {
                ...listing.claimer,
                rating: selectedRating,
              },
            }
          : listing
      )
    );

    setToast({ type: "success", message: "NGO rated successfully!" });
    setRatingTarget(null);
    setSelectedRating(0);
  } catch (err) {
    setToast({
      type: "error",
      message: err.message || "Unable to submit rating.",
    });
  } finally {
    setRatingLoading(false);
  }
};
  const getPageNumbers = () => {
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, currentPage + 2);
    if (currentPage <= 3) end = Math.min(5, totalPages);
    if (currentPage >= totalPages - 2) start = Math.max(1, totalPages - 4);

    const pages = [];
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  const pageNumbers = getPageNumbers();
  const hasFilters = Boolean(search) || activeFilter !== "all";

  /* ----- render ----- */

  return (
    <div className="donor-listings-container">
      {/* Header */}
      <header className="donor-page-header">
        <div>
          <h1>My donations</h1>
          <p>Manage your food donations and track each one from listing to handover.</p>
        </div>

        <Link to="/post" className="post-new-btn">
          <span aria-hidden="true">+</span>
          Post new donation
        </Link>
      </header>

      {/* Statistics (whole account, not just the current page) */}
      <div className="donor-stats-grid">
        <div className="donor-stat-card">
          <div className="stat-icon total-icon" aria-hidden="true">▣</div>
          <div>
            <p>Total donations</p>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="donor-stat-card">
          <div className="stat-icon active-icon" aria-hidden="true">✓</div>
          <div>
            <p>Active</p>
            <h2>{stats.active}</h2>
          </div>
        </div>

        <div className="donor-stat-card">
          <div className="stat-icon claimed-icon" aria-hidden="true">↗</div>
          <div>
            <p>Claimed</p>
            <h2>{stats.claimed}</h2>
          </div>
        </div>

        <div className="donor-stat-card">
          <div className="stat-icon distributed-icon" aria-hidden="true">♡</div>
          <div>
            <p>Distributed</p>
            <h2>{stats.distributed}</h2>
          </div>
        </div>
      </div>

      {/* Listings */}
      <section className="donor-listings-section">
        <div className="listings-section-heading">
          <div>
            <h2>Your food listings</h2>
            <p>Every donation you have posted, newest status first.</p>
          </div>

          <span className="donation-count">
            {totalCount} {totalCount === 1 ? "donation" : "donations"}
          </span>
        </div>

        {/* Search */}
        <div className="donor-toolbar">
          <div className="donor-search-box">
            <span aria-hidden="true">⌕</span>

            <input
              type="text"
              placeholder="Search by title or source"
              aria-label="Search donations"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />

            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="donor-filter-list" role="group" aria-label="Filter by status">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={activeFilter === filter.value}
              className={
                activeFilter === filter.value
                  ? "donor-filter active-filter"
                  : "donor-filter"
              }
              onClick={() => handleFilterChange(filter.value)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Loading (first load only) */}
        {loading && (
          <div className="donor-loading" role="status">
            <div className="donor-spinner" />
            <p>Loading your donations…</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="donor-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={fetchListings}>Try again</button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && listings.length === 0 && (
          <div className="donor-empty-state">
            <div className="empty-icon" aria-hidden="true">♡</div>
            <h3>No donations found</h3>
            <p>
              {hasFilters
                ? "Nothing matches your search or filter. Try a different one."
                : "You haven't posted any food donations yet."}
            </p>

            {!hasFilters && (
              <Link to="/post" className="post-new-btn">
                Post your first donation
              </Link>
            )}
          </div>
        )}

        {/* Cards */}
        {!loading && !error && listings.length > 0 && (
          <div
            className={`donor-listings-grid ${refreshing ? "is-refreshing" : ""}`}
            ref={listingsGridRef}
            aria-busy={refreshing}
          >
            {listings.map((listing) => {
              const status = getStatus(listing);
              const isActive = status === "listed";
              const mins = isActive ? minutesLeft(listing.safe_until) : null;
              const showClaimer =
                listing.claimer && ["claimed", "picked_up", "distributed"].includes(status);

              const cardClass = [
                "donor-listing-card",
                status === "expired" ? "expired-card" : "",
                status === "cancelled" ? "cancelled-card" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <article className={cardClass} key={listing.id}>
                  <div className="donor-card-image">
                    <img
                      src={getImage(listing)}
                      alt={listing.title}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                    />
                    <span className={`donor-status-badge status-${status}`}>
                      {statusLabels[status] || status}
                    </span>
                  </div>

                  <div className="donor-listing-content">
                    <div className="donor-card-meta">
                      <span className="donor-card-category">{listing.category}</span>
                      {isActive && (
                        <span className={`countdown-chip ${countdownTone(mins)}`}>
                          {formatCountdown(mins)}
                        </span>
                      )}
                    </div>

                    <h3>{listing.title}</h3>
                    <p className="donor-source">{listing.source_name}</p>

                    <dl className="donor-card-details">
                      <div>
                        <dt>Portions</dt>
                        <dd>{listing.portions}</dd>
                      </div>
                      <div>
                        <dt>Food type</dt>
                        <dd>{listing.food_type}</dd>
                      </div>
                      <div>
                        <dt>Location</dt>
                        <dd className="capitalize">
                          {[listing.area, listing.city].filter(Boolean).join(", ")}
                        </dd>
                      </div>
                      <div>
                        <dt>Safe until</dt>
                        <dd>{formatDate(listing.safe_until)}</dd>
                      </div>
                    </dl>

                    {showClaimer && (
                      <div className="donor-claimer-details">
                        <h4>Claimed by NGO</h4>
                        <p><span>NGO:</span> {listing.claimer.ngo_username}</p>
                        {ngoRatings[listing.claimer.ngo_id] && (
  <div className="ngo-average-rating">
    {ngoRatings[listing.claimer.ngo_id].total_ratings > 0 ? (
      <>
        <span className="ngo-rating-star">★</span>
        <strong>
          {Number(
            ngoRatings[listing.claimer.ngo_id].average_rating
          ).toFixed(1)}
        </strong>
        <span>/ 5</span>
        <span className="ngo-rating-count">
          ({ngoRatings[listing.claimer.ngo_id].total_ratings} ratings)
        </span>
      </>
    ) : (
      <span className="ngo-rating-empty">No ratings yet</span>
    )}
  </div>
)}
                        <p><span>Volunteer:</span> {listing.claimer.volunteer_name}</p>
                        <p><span>Phone:</span> {listing.claimer.volunteer_phone}</p>

                        {status === "claimed" && listing.pickup_code && (
                          <div className="pickup-code-box">
                            <span>Pickup code</span>
                            <strong>{listing.pickup_code}</strong>
                          </div>
                        )}
                        {listing.claim_status === "distributed" && (
  <div className="donor-rating-section">
    {listing.claimer.rating ? (
      <p className="rating-submitted">
        Your rating: {"★".repeat(listing.claimer.rating)}
        {"☆".repeat(5 - listing.claimer.rating)}
      </p>
    ) : (
      <button
        type="button"
        className="rate-ngo-btn"
        onClick={() => {
          setRatingTarget({
            claim_id: listing.claimer.claim_id,
            listing_id: listing.id,
            ngo_username: listing.claimer.ngo_username,
          });
          setSelectedRating(0);
        }}
      >
        Rate NGO
      </button>
    )}
  </div>
)}
                      </div>
                    )}

                    {status === "expired" && (
                      <div className="wasted-message">
                        This donation expired before it was claimed.
                      </div>
                    )}

                    <div className="donor-card-actions">
                      <Link to={`/listings/${listing.id}`} className="view-listing-btn">
                        View details
                      </Link>

                      {isActive && (
                        <>
                          <Link
                            to={`/donor/listings/${listing.id}/edit`}
                            className="edit-listing-btn"
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            className="cancel-listing-btn"
                            onClick={() => setCancelTarget(listing)}
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {!loading && !error && totalCount > 0 && (
          <nav className="donor-pagination" aria-label="Pagination">
            <p className="pagination-info">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, totalCount)} of {totalCount} donations
            </p>

            <div className="pagination-controls">
              <button
                type="button"
                className="pagination-arrow"
                disabled={!hasPrevious}
                onClick={() => changePage(currentPage - 1)}
              >
                ← Previous
              </button>

              {pageNumbers[0] > 1 && (
                <>
                  <button type="button" className="pagination-page" onClick={() => changePage(1)}>
                    1
                  </button>
                  {pageNumbers[0] > 2 && <span className="pagination-dots">…</span>}
                </>
              )}

              {pageNumbers.map((page) => (
                <button
                  key={page}
                  type="button"
                  aria-current={currentPage === page ? "page" : undefined}
                  className={
                    currentPage === page
                      ? "pagination-page active-page"
                      : "pagination-page"
                  }
                  onClick={() => changePage(page)}
                >
                  {page}
                </button>
              ))}

              {pageNumbers[pageNumbers.length - 1] < totalPages && (
                <>
                  {pageNumbers[pageNumbers.length - 1] < totalPages - 1 && (
                    <span className="pagination-dots">…</span>
                  )}
                  <button
                    type="button"
                    className="pagination-page"
                    onClick={() => changePage(totalPages)}
                  >
                    {totalPages}
                  </button>
                </>
              )}

              <button
                type="button"
                className="pagination-arrow"
                disabled={!hasNext}
                onClick={() => changePage(currentPage + 1)}
              >
                Next →
              </button>
            </div>
          </nav>
        )}
      </section>

      {/* Cancel confirmation */}
      {cancelTarget && (
        <div
          className="donor-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-title"
          onClick={() => !cancelLoading && setCancelTarget(null)}
        >
          <div className="donor-modal" onClick={(e) => e.stopPropagation()}>
            <h3 id="cancel-title">Cancel this donation?</h3>
            <p>
              “{cancelTarget.title}” will be removed from the public board. NGOs will no
              longer be able to claim it.
            </p>
            <div className="donor-modal-actions">
              <button
                type="button"
                className="modal-secondary"
                disabled={cancelLoading}
                onClick={() => setCancelTarget(null)}
              >
                Keep donation
              </button>
              <button
                type="button"
                className="modal-danger"
                disabled={cancelLoading}
                onClick={confirmCancel}
              >
                {cancelLoading ? "Cancelling…" : "Cancel donation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {ratingTarget && (
  <div
    className="rating-modal-backdrop"
    role="dialog"
    aria-modal="true"
    onClick={() => !ratingLoading && setRatingTarget(null)}
  >
    <div
      className="donor-rating-modal"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="rating-modal-close"
        onClick={() => setRatingTarget(null)}
        disabled={ratingLoading}
      >
        ×
      </button>

      <h3>Rate NGO</h3>
      <p>How was your experience with {ratingTarget.ngo_username}?</p>

      <div className="rating-stars">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={star <= selectedRating ? "rating-star selected" : "rating-star"}
            onClick={() => setSelectedRating(star)}
            disabled={ratingLoading}
          >
            ★
          </button>
        ))}
      </div>

      <button
        type="button"
        className="rating-submit-btn"
        onClick={submitRating}
        disabled={selectedRating === 0 || ratingLoading}
      >
        {ratingLoading ? "Submitting..." : "Submit Rating"}
      </button>
    </div>
  </div>
)}

      {/* Toast */}
      {toast && (
        <div
          className={`donor-toast ${toast.type === "error" ? "toast-error" : ""}`}
          role="status"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default DonorListings;