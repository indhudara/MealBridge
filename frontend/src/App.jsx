import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";
import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import FoodListings from "./pages/FoodListings";
import ListingDetails from "./pages/ListingDetails";
import PostFood from "./pages/PostFood";
import DonorListings from "./pages/DonorListings";
import EditListing from "./pages/EditListing";
import NGOClaims from "./pages/NGOClaims";
import ClaimDetails from "./pages/ClaimDetails";
import DonorDashboard from "./pages/DonorDashboard";
import NGODashboard from "./pages/NGODashboard";

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        {/* Spec: "/" redirects to /listings */}
        <Route path="/" element={<Navigate to="/listings" replace />} />

        {/* Home page moved here. Point the navbar's "How to Donate" link at this path. */}
        <Route path="/home" element={<Home />} />

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/listings" element={<FoodListings />} />
        <Route path="/listings/:id" element={<ListingDetails />} />

        {/* NGO routes */}
        <Route
          path="/claims"
          element={
            <ProtectedRoute allowedRoles={["ngo"]}>
              <NGOClaims />
            </ProtectedRoute>
          }
        />
        <Route
          path="/claims/:id"
          element={
            <ProtectedRoute allowedRoles={["ngo"]}>
              <ClaimDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/ngo"
          element={
            <ProtectedRoute allowedRoles={["ngo"]}>
              <NGODashboard />
            </ProtectedRoute>
          }
        />

        {/* Donor routes */}
        <Route
          path="/post"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <PostFood />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <DonorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor/listings"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <DonorListings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/donor/listings/:id/edit"
          element={
            <ProtectedRoute allowedRoles={["donor"]}>
              <EditListing />
            </ProtectedRoute>
          }
        />

        {/* Any logged-in user */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        <Route path="/not-found" element={<NotFound />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
