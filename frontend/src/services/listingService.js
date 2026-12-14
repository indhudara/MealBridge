import { apiFetch } from "../api";

export const getListings = (params = {}) => {
  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      queryParams.append(key, value);
    }
  });

  return apiFetch(`/listings/?${queryParams.toString()}`);
};

export const getAreas = () => {
  return apiFetch("/areas/");
};

export const getListingDetails = (id) => {
  return apiFetch(`/listings/${id}/`);
};

export const getMyListings = (params = {}) => {
  const queryParams = new URLSearchParams({
    page_size: 5,
    ...params,
  });

  return apiFetch(`/listings/mine/?${queryParams.toString()}`);
};

export const updateListing = (id, updatedData) => {
  return apiFetch(`/listings/${id}/edit/`, {
    method: "PATCH",
    body: updatedData,
  });
};

export const cancelListing = (id) => {
  return apiFetch(`/listings/${id}/cancel/`, {
    method: "DELETE",
  });
};

export const claimListing = (listingId, volunteerName, volunteerPhone) => {
  return apiFetch("/claims/", {
    method: "POST",
    body: {
      listing: listingId,
      volunteer_name: volunteerName,
      volunteer_phone: volunteerPhone,
    },
  });
};

export const getExpiringListings = () =>
  apiFetch("/listings/expiring/");

export const getListingForEdit = (id) => {
  return apiFetch(`/listings/${id}/edit/`);
};