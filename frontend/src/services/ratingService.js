import { apiFetch } from "../api";

export const getNGORating = (ngoId) =>
  apiFetch(`/ngos/${ngoId}/rating/`);

export const rateClaim = (claimId, rating) =>
  apiFetch(`/claims/${claimId}/rate/`, {
    method: "POST",
    body: { rating },
  });