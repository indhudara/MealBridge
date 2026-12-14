import { apiFetch } from "../api";

export const getDonorDashboard = () =>
  apiFetch("/dashboard/donor/");

export const getNGODashboard = () =>
  apiFetch("/dashboard/ngo/");