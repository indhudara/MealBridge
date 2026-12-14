import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getClaimDetails,
  verifyPickup,
  distributeFood,
  releaseClaim,
} from "../services/claimService";
import "./ClaimDetails.css";

const STEPS = [
  ["claimed", "Claimed"],
  ["picked_up", "Picked up"],
  ["distributed", "Distributed"],
];

function ClaimDetails() {
  const { id } = useParams();

  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [pickupCode, setPickupCode] = useState("");
  const [peopleFed, setPeopleFed] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [actionLoading, setActionLoading] = useState(false);

  const [modal, setModal] = useState({
    open: false,
    type: "",
    title: "",
    text: "",
  });

  useEffect(() => {
    const fetchClaim = async () => {
      setLoading(true);
      setError("");

      try {
        setClaim(await getClaimDetails(id));
      } catch (err) {
        setError(err.message || "Unable to load claim details.");
      } finally {
        setLoading(false);
      }
    };

    fetchClaim();
  }, [id, reloadKey]);

  const runAction = async (action, successText, failText) => {
    setActionLoading(true);
    setMessage({ type: "", text: "" });

    try {
      await action();
      setClaim(await getClaimDetails(id));
      setPickupCode("");
      setPeopleFed("");
      setMessage({ type: "success", text: successText });
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || failText,
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyPickup = (e) => {
    e.preventDefault();

    if (!/^\d{4}$/.test(pickupCode)) {
      setMessage({
        type: "error",
        text: "Enter a valid 4-digit pickup code.",
      });
      return;
    }

    runAction(
      () => verifyPickup(id, pickupCode),
      "Pickup verified.",
      "Wrong pickup code. Nothing was changed."
    );
  };

  const handleDistribution = (e) => {
    e.preventDefault();

    if (!Number.isInteger(Number(peopleFed)) || Number(peopleFed) <= 0) {
      setMessage({
        type: "error",
        text: "Enter the number of people fed.",
      });
      return;
    }

    runAction(
      () => distributeFood(id, peopleFed),
      "Distribution completed.",
      "Distribution failed."
    );
  };

  const handleRelease = () => {
    setModal({
      open: true,
      type: "confirm",
      title: "Release this claim?",
      text: "Are you sure you want to release this food claim? Other NGOs will be able to claim this food.",
    });
  };

  const confirmRelease = async () => {
    setActionLoading(true);

    try {
      await releaseClaim(id);

      const updatedClaim = await getClaimDetails(id);
      setClaim(updatedClaim);

      setModal({
        open: true,
        type: "success",
        title: "Claim Released!",
        text: "Your claim has been successfully released. Other NGOs can now claim this food.",
      });
    } catch (err) {
      setModal({
        open: true,
        type: "error",
        title: "Release Failed",
        text: err.message || "Unable to release this claim. Please try again.",
      });
    } finally {
      setActionLoading(false);
    }
  };

  const closeModal = () => {
    if (actionLoading) return;

    setModal({
      open: false,
      type: "",
      title: "",
      text: "",
    });
  };

  if (loading) return <p className="claim-state">Loading claim...</p>;

  if (error) {
    return (
      <div className="claim-state">
        <p>{error}</p>
        <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
          Retry
        </button>
        <Link to="/claims">Back to my claims</Link>
      </div>
    );
  }

  if (!claim) return <p className="claim-state">Claim not found.</p>;

  const currentStep = STEPS.findIndex(([key]) => key === claim.status);
  const formatDateTime = (value) => {
  if (!value) return "Pending";

  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

  return (
    <div className="claim-details-container">
      <Link to="/claims" className="back-link">
        ← Back to my claims
      </Link>

      <header className="claim-details-header">
        <div>
          <h1>{claim.listing_title}</h1>
          <p>{claim.source_name}</p>
        </div>

        <span className={`claim-status ${claim.status}`}>
          {claim.status?.replace("_", " ")}
        </span>
      </header>

      {claim.status !== "released" && (
  <ol className="claim-steps">
    {STEPS.map(([key, label], index) => {
      const timestamp =
        key === "claimed"
          ? claim.claimed_at
          : key === "picked_up"
          ? claim.picked_up_at
          : claim.distributed_at;

      return (
        <li key={key} className={index <= currentStep ? "done" : ""}>
          <span>{index <= currentStep ? "✓" : index + 1}</span>

          <div>
            <strong>{label}</strong>
            <small>{formatDateTime(timestamp)}</small>
          </div>
        </li>
      );
    })}
  </ol>
)}

      {message.text && (
        <p className={`claim-message ${message.type}`} role="status">
          {message.text}
        </p>
      )}

      <div className="claim-details-grid">
        <section className="claim-info-card">
          {claim.status === "claimed" && (
            <>
              <h2>Verify pickup</h2>
              <p>Ask the donor for the 4-digit pickup code.</p>

              <form onSubmit={handleVerifyPickup}>
                <input
                  type="text"
                  className="code-input"
                  aria-label="Pickup code"
                  value={pickupCode}
                  onChange={(e) =>
                    setPickupCode(
                      e.target.value.replace(/\D/g, "").slice(0, 4)
                    )
                  }
                  placeholder="0000"
                  inputMode="numeric"
                  required
                />

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={actionLoading || pickupCode.length !== 4}
                >
                  {actionLoading ? "Please wait..." : "Verify pickup"}
                </button>
              </form>

              <button
                type="button"
                className="release-btn"
                onClick={handleRelease}
                disabled={actionLoading}
              >
                Release claim
              </button>
            </>
          )}

          {claim.status === "picked_up" && (
            <>
              <h2>Record distribution</h2>
              <p>How many people received the food?</p>

              <form onSubmit={handleDistribution}>
                <input
                  type="number"
                  min="1"
                  aria-label="People fed"
                  value={peopleFed}
                  onChange={(e) => setPeopleFed(e.target.value)}
                  placeholder="Number of people fed"
                  required
                />

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={actionLoading}
                >
                  {actionLoading ? "Please wait..." : "Complete distribution"}
                </button>
              </form>
            </>
          )}

          {claim.status === "distributed" && (
            <div className="claim-summary">
              <h2>Distribution summary</h2>
              <strong>{claim.people_fed}</strong>
              <p>people fed</p>
            </div>
          )}

          {claim.status === "released" && (
            <>
              <h2>Claim released</h2>
              <p>This claim has been released.</p>
              <Link to="/listings">Browse food</Link>
            </>
          )}
        </section>

        <section className="claim-info-card">
          <h2>Claim details</h2>

          <dl>
            <dt>Portions</dt>
            <dd>{claim.portions_claimed}</dd>

            <dt>Weight</dt>
            <dd>{Number(claim.estimated_weight_kg)} kg</dd>

            <dt>Volunteer</dt>
            <dd>{claim.volunteer_name}</dd>

            <dt>Phone</dt>
            <dd>
              <a href={`tel:${claim.volunteer_phone}`}>
                {claim.volunteer_phone}
              </a>
            </dd>
          </dl>
        </section>
      </div>

      {/* Custom Release Modal */}
      {modal.open && (
        <div
          className="claim-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="claim-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="claim-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`claim-modal-icon ${modal.type}`}>
              {modal.type === "confirm" && "?"}
              {modal.type === "success" && "✓"}
              {modal.type === "error" && "!"}
            </div>

            <h2 id="claim-modal-title">{modal.title}</h2>

            <p>{modal.text}</p>

            {modal.type === "confirm" ? (
              <div className="claim-modal-actions">
                <button
                  type="button"
                  className="modal-cancel-btn"
                  onClick={closeModal}
                  disabled={actionLoading}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="modal-release-btn"
                  onClick={confirmRelease}
                  disabled={actionLoading}
                >
                  {actionLoading ? "Releasing..." : "Yes, Release"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="modal-done-btn"
                onClick={closeModal}
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ClaimDetails;