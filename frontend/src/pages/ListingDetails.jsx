import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getListingDetails, claimListing } from "../services/listingService";
import { useAuth } from "../context/AuthContext";
import "./ListingDetails.css";

const PLACEHOLDER_IMAGE = "https://placehold.co/800x450?text=Food+Donation";

/* ---------- display helpers (the server stays the source of truth) ---------- */

const minutesUntil = (safeUntil, now) =>
  Math.max(0, Math.floor((new Date(safeUntil).getTime() - now) / 60000));

const formatTimeLeft = (minutes) => {
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)} d ${hours % 24} h`;
  if (hours > 0) return `${hours} h ${minutes % 60} m`;
  return `${minutes} m`;
};

const timeTone = (minutes) => {
  if (minutes < 120) return "tone-urgent";
  if (minutes < 24 * 60) return "tone-soon";
  return "tone-ok";
};

const formatDate = (date) => {
  if (!date) return null;
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusLabels = {
  listed: "Available",
  claimed: "Claimed",
  picked_up: "Picked up",
  distributed: "Distributed",
  cancelled: "Cancelled",
  expired: "Expired",
};

const claimStatusLabels = {
  claimed: "Claimed",
  picked_up: "Picked up",
  distributed: "Distributed",
  released: "Released",
};

function ListingDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [volunteerName, setVolunteerName] = useState("");
  const [volunteerPhone, setVolunteerPhone] = useState("");
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState("");
  const [claimErrorCode, setClaimErrorCode] = useState(null);
  const [claimSuccess, setClaimSuccess] = useState(null);

  const [now, setNow] = useState(Date.now());
  const [reloadKey, setReloadKey] = useState(0);
  const loadedIdRef = useRef(null);

  // Countdown ticks locally. It does not poll the server.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const timeUp =
    listing?.status === "listed" &&
    new Date(listing.safe_until).getTime() <= now;

  // Countdown reached zero: ask the server once.
  useEffect(() => {
    if (timeUp) setReloadKey((key) => key + 1);
  }, [timeUp]);

  useEffect(() => {
    const fetchDetails = async () => {
      // Full-page loader only for a new listing. Refetches stay silent.
      if (loadedIdRef.current !== id) setLoading(true);
      setError("");
      setNotFound(false);

      try {
        const data = await getListingDetails(id);
        setListing(data);
        loadedIdRef.current = id;
      } catch (err) {
        const code = err.status ?? err.response?.status;
        if (code === 404) {
          // Expired, restricted or missing: the server answers the same way.
          setNotFound(true);
          setListing(null);
        } else {
          setError(err.message || "Unable to load listing details.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id, reloadKey]);

  const handleClaim = async (e) => {
    e.preventDefault();
    setClaimError("");
    setClaimErrorCode(null);
    setClaimLoading(true);

    try {
      const data = await claimListing(id, volunteerName.trim(), volunteerPhone.trim());
      setClaimSuccess(data);
      setListing((prev) => ({ ...prev, status: "claimed", is_available: false }));
    } catch (err) {
      const code = err.status ?? err.response?.status;

      if (code === 409) {
        navigate("/listings", {
          state: { notice: "Someone else claimed that food first. Pick another one." },
        });
      } else if (code === 410) {
        navigate("/listings", {
          state: { notice: "That food has expired and was removed." },
        });
      } else if (code === 401) {
        setClaimErrorCode(401);
        setClaimError("Your session has ended. Please log in again.");
      } else if (code === 403) {
        setClaimError("Your NGO is not licensed for restricted food yet.");
      } else {
        setClaimError(err.message || "Unable to claim this listing.");
      }
    } finally {
      setClaimLoading(false);
    }
  };

  /* ---------- early states ---------- */

  if (loading) {
    return (
      <div className="details-message" role="status">
        <div className="details-spinner" />
        <p>Loading listing…</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="details-message">
        <h1>This listing is no longer available</h1>
        <p>It may have expired, been claimed, or been removed by the donor.</p>
        <Link to="/listings" className="details-primary-link">
          Browse available food
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="details-message" role="alert">
        <h1>Couldn’t load this listing</h1>
        <p>{error}</p>
        <div className="details-message-actions">
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
            Try again
          </button>
          <Link to="/listings">Back to listings</Link>
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="details-message">
        <p>Listing not found.</p>
        <Link to="/listings">Back to listings</Link>
      </div>
    );
  }

  /* ---------- derived values ---------- */

  const isNGO = user?.user_type === "ngo";
  const isDonor = user?.user_type === "donor";
  const isLicensed = user?.is_licensed;

  const expired = timeUp || (listing.status === "listed" && listing.is_expired);
  const statusKey = expired ? "expired" : listing.status;
  const statusText = statusLabels[statusKey] || statusKey || "Unavailable";

  const isAvailable = listing.is_available && listing.status === "listed" && !expired;
  const minutesLeft = listing.status === "listed" && !expired
    ? minutesUntil(listing.safe_until, now)
    : null;

  const image = listing.imageUrl || listing.image_url || PLACEHOLDER_IMAGE;
  const claimer = listing.claimer;
  const pickupCode = claimSuccess?.pickup_code || listing.pickup_code;

  // Why the claim button cannot be used ("" means it can).
  let blockedReason = "";
  if (isDonor) {
    const donorReasons = {
      listed: "This is your donation. Donors cannot claim food.",
      expired: "This donation expired before it was claimed.",
      cancelled: "You cancelled this donation.",
      claimed: "An NGO has claimed this donation. Share the pickup code at handover.",
      picked_up: "This donation has been picked up.",
      distributed: "This donation was distributed. Thank you!",
    };
    blockedReason = donorReasons[statusKey] || "Donors cannot claim food.";
  } else if (!isAuthenticated) {
    blockedReason = "Log in as an NGO to claim this food.";
  } else if (!isNGO) {
    blockedReason = "Only NGO accounts can claim food.";
  } else if (listing.is_restricted && !isLicensed) {
    blockedReason = "Your NGO is not licensed for restricted food yet.";
  } else if (!isAvailable) {
    const reasons = {
      expired: "This food has expired and can no longer be claimed.",
      claimed: "Another NGO has already claimed this food.",
      picked_up: "This food has already been picked up.",
      distributed: "This food has already been distributed.",
      cancelled: "The donor cancelled this donation.",
    };
    blockedReason = reasons[statusKey] || "This food is no longer available for claiming.";
  }

  const facts = [
    ["Source", listing.source_name],
    ["Category", listing.category],
    ["Food type", listing.food_type],
    ["Portions", listing.portions],
    [
      "Estimated weight",
      listing.estimated_weight_kg != null
        ? `${Number(listing.estimated_weight_kg)} kg`
        : null,
    ],
    ["Pickup area", [listing.area, listing.city].filter(Boolean).join(", ")],
    ["Prepared at", formatDate(listing.prepared_at)],
    ["Safe until", formatDate(listing.safe_until)],
    ["Restricted food", listing.is_restricted ? "Yes" : "No"],
  ];

  /* ---------- render ---------- */

  return (
    <div className="details-container">
      <Link to={isDonor ? "/donor/listings" : "/listings"} className="back-link">
        ← Back to listings
      </Link>

      <div className="details-layout">
        <section className="details-card">
          <img
            src={image}
            alt={listing.title}
            className="details-image"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = PLACEHOLDER_IMAGE;
            }}
          />

          <div className="details-content">
            <div className="details-heading">
              <h1>{listing.title}</h1>
              <span className={`details-status status-${statusKey}`}>{statusText}</span>
            </div>

            <dl className="details-facts">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className={label === "Pickup area" ? "capitalize" : undefined}>
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <aside className="details-side">
          {minutesLeft !== null && !claimSuccess && (
            <div className={`panel time-panel ${timeTone(minutesLeft)}`}>
              <span>Safe for another</span>
              <strong>{formatTimeLeft(minutesLeft)}</strong>
            </div>
          )}

          <div className="panel">
            <h2>Claim this food</h2>

            {claimSuccess ? (
              <div className="claim-success">
                <p>Claimed. Show this code to the donor at pickup:</p>
                <strong>{pickupCode}</strong>
                <Link to="/claims">View my claims</Link>
              </div>
            ) : blockedReason ? (
              <>
                <button type="button" className="claim-btn" disabled>
                  Claim food
                </button>
                <p className="claim-reason">{blockedReason}</p>
                {!isAuthenticated && (
                  <Link to="/login" className="details-primary-link">
                    Log in
                  </Link>
                )}
                {isDonor && (
                  <div className="donor-links">
                    {statusKey === "listed" && (
                      <Link
                        to={`/donor/listings/${listing.id}/edit`}
                        className="details-primary-link"
                      >
                        Edit donation
                      </Link>
                    )}
                    <Link to="/donor/listings" className="details-secondary-link">
                      Go to My Listings
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <form onSubmit={handleClaim} className="claim-form">
                <label htmlFor="volunteerName">Volunteer name</label>
                <input
                  id="volunteerName"
                  type="text"
                  value={volunteerName}
                  onChange={(e) => setVolunteerName(e.target.value)}
                  required
                  maxLength={100}
                  autoComplete="name"
                />

                <label htmlFor="volunteerPhone">Volunteer phone</label>
                <input
                  id="volunteerPhone"
                  type="tel"
                  value={volunteerPhone}
                  onChange={(e) => setVolunteerPhone(e.target.value)}
                  required
                  maxLength={15}
                  pattern="[0-9+\s\-]{7,15}"
                  title="Enter 7 to 15 digits"
                  autoComplete="tel"
                />

                {claimError && (
                  <p className="claim-error" role="alert">
                    {claimError}{" "}
                    {claimErrorCode === 401 && <Link to="/login">Log in</Link>}
                  </p>
                )}

                <button type="submit" className="claim-btn" disabled={claimLoading}>
                  {claimLoading ? "Claiming…" : "Claim food"}
                </button>
              </form>
            )}
          </div>

          {(claimer || (pickupCode && !claimSuccess)) && (
            <div className="panel">
              <h2>Claim information</h2>

              {claimer && (
                <dl className="claim-facts">
                  <dt>NGO</dt>
                  <dd>{claimer.ngo_username || "—"}</dd>
                  <dt>Volunteer</dt>
                  <dd>{claimer.volunteer_name || "—"}</dd>
                  <dt>Phone</dt>
                  <dd>{claimer.volunteer_phone || "—"}</dd>
                  <dt>Status</dt>
                  <dd>
                    {claimStatusLabels[claimer.claim_status || listing.claim_status] ||
                      statusText}
                  </dd>
                </dl>
              )}

              {pickupCode && !claimSuccess && listing.status === "claimed" && (
                <div className="pickup-code">
                  <span>Pickup code</span>
                  <strong>{pickupCode}</strong>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default ListingDetails;
