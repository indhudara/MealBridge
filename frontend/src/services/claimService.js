import { apiFetch } from "../api";

// Get all claims belonging to the logged-in NGO
export const getMyClaims = () => {
  return apiFetch("/claims/");
};

// Claim a food listing
export const createClaim = (claimData) => {
  return apiFetch("/claims/", {
    method: "POST",
    body: claimData,
  });
};

// Get claim details
export const getClaimDetails = (id) => {
  return apiFetch(`/claims/${id}/`);
};

// Verify food pickup
export const verifyPickup = (id, pickupCode) => {
  return apiFetch(`/claims/${id}/pickup/`, {
    method: "POST",
    body: { pickup_code: pickupCode },
  });
};

// Mark food as distributed
export const distributeFood = (id, peopleFed) => {
  return apiFetch(`/claims/${id}/distribute/`, {
    method: "POST",
    body: { people_fed: Number(peopleFed) },
  });
};

// Release a claim
export const releaseClaim = (id) => {
  return apiFetch(`/claims/${id}/release/`, {
    method: "POST",
  });
};

// Rate an NGO after food distribution
export const rateNGO = (claimId, rating) => {
  return apiFetch(`/claims/${claimId}/rate/`, {
    method: "POST",
    body: { rating: Number(rating) },
  });
};

export const getNGORating = (ngoId) =>
  apiFetch(`/ngos/${ngoId}/rating/`);