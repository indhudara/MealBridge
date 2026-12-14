import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyClaims } from "../services/claimService";
import "./NGOClaims.css";

const STATUS = {
  claimed: { label: "Claimed", action: "Pickup / Release" },
  picked_up: { label: "Picked Up", action: "Record people fed" },
  distributed: { label: "Distributed", action: "View summary" },
  released: { label: "Released", action: "View details" },
};

const PAGE_SIZE = 4;

const formatDateTime = (value) => {
  if (!value) return null;

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getLocalDate = (value) => {
  if (!value) return "";

  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function NGOClaims() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [activeFilter, setActiveFilter] = useState("all");

  const [searchTerm, setSearchTerm] = useState("");
  const [volunteerSearch, setVolunteerSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const fetchClaims = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getMyClaims();
        const claimsData = data.results || data;

        setClaims(
          [...claimsData].sort(
            (a, b) =>
              new Date(b.claimed_at || 0) -
              new Date(a.claimed_at || 0)
          )
        );

        setCurrentPage(1);
      } catch (err) {
        setError(err.message || "Unable to load claims.");
      } finally {
        setLoading(false);
      }
    };

    fetchClaims();
  }, [reloadKey]);

  const filteredByStatus =
    activeFilter === "all"
      ? claims
      : claims.filter((claim) => claim.status === activeFilter);

  const filteredClaims = filteredByStatus.filter((claim) => {
    const search = searchTerm.trim().toLowerCase();
    const volunteer = volunteerSearch.trim().toLowerCase();

    const matchesSearch =
      !search ||
      claim.listing_title?.toLowerCase().includes(search) ||
      claim.source_name?.toLowerCase().includes(search);

    const matchesVolunteer =
      !volunteer ||
      claim.volunteer_name?.toLowerCase().includes(volunteer);

    const claimDate = getLocalDate(claim.claimed_at);

    const matchesFromDate =
      !fromDate || (claimDate && claimDate >= fromDate);

    const matchesToDate =
      !toDate || (claimDate && claimDate <= toDate);

    return (
      matchesSearch &&
      matchesVolunteer &&
      matchesFromDate &&
      matchesToDate
    );
  });

  const totalPages = Math.ceil(filteredClaims.length / PAGE_SIZE);

  const currentClaims = filteredClaims.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleFilterChange = (filter) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setVolunteerSearch("");
    setFromDate("");
    setToDate("");
    setCurrentPage(1);
  };

  const tabs = [
    { key: "all", label: "All" },
    ...Object.entries(STATUS).map(([key, value]) => ({
      key,
      label: value.label,
    })),
  ];

  const hasActiveFilters =
    searchTerm || volunteerSearch || fromDate || toDate;

  return (
    <div className="ngo-claims-container">
      <header className="ngo-claims-header">
        <h1>My Claims</h1>
        <p>Track and manage the food donations claimed by your NGO.</p>
      </header>

      {loading && <p className="claims-message">Loading claims...</p>}

      {!loading && error && (
        <div className="claims-message claims-error">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="claims-filter-tabs">
            {tabs.map((tab) => {
              const count =
                tab.key === "all"
                  ? claims.length
                  : claims.filter((claim) => claim.status === tab.key).length;

              return (
                <button
                  key={tab.key}
                  type="button"
                  className={`claims-filter-btn ${
                    activeFilter === tab.key ? "active" : ""
                  }`}
                  onClick={() => handleFilterChange(tab.key)}
                >
                  {tab.label}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="claims-search-filters">
            <input
              type="search"
              placeholder="Search food or canteen name..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />

            <input
              type="search"
              placeholder="Search volunteer name..."
              value={volunteerSearch}
              onChange={(e) => {
                setVolunteerSearch(e.target.value);
                setCurrentPage(1);
              }}
            />

            <div className="claims-date-filter">
              <label>
                From
                <input
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(e) => {
                    setFromDate(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </label>

              <label>
                To
                <input
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </label>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="claims-clear-btn"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>

          {filteredClaims.length === 0 ? (
  <p className="claims-message">
    No matching claims found.
  </p>
) : (
            <>
              <div className="claims-grid">
                {currentClaims.map((claim) => {
                  const status = STATUS[claim.status] || {
                    label: claim.status,
                    action: "View details",
                  };

                  const needsCode =
                    claim.status === "claimed" ||
                    claim.status === "picked_up";

                  return (
                    <article className="claim-card" key={claim.id}>
                      <div className="claim-card-header">
                        <h2>{claim.listing_title}</h2>
                        <span className={`claim-status ${claim.status}`}>
                          {status.label}
                        </span>
                      </div>

                      <p className="claim-source">{claim.source_name}</p>

                      {needsCode && claim.pickup_code && (
                        <div className="pickup-code">
                          <span>Pickup code</span>
                          <strong>{claim.pickup_code}</strong>
                        </div>
                      )}

                      <dl className="claim-facts">
                        <dt>Portions</dt>
                        <dd>{claim.portions_claimed}</dd>

                        <dt>Weight</dt>
                        <dd>{Number(claim.estimated_weight_kg)} kg</dd>

                        <dt>Volunteer</dt>
                        <dd>{claim.volunteer_name}</dd>

                        <dt>Phone</dt>
                        <dd>{claim.volunteer_phone}</dd>

                        <dt>Claimed At</dt>
                        <dd>{formatDateTime(claim.claimed_at) || "—"}</dd>
                      </dl>

                      <Link
                        to={`/claims/${claim.id}`}
                        className="claim-details-btn"
                      >
                        {status.action} →
                      </Link>
                    </article>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="claims-pagination">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((page) => page - 1)}
                  >
                    Previous
                  </button>

                  <span>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((page) => page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default NGOClaims;