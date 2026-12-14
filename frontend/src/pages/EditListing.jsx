import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { getListingForEdit, updateListing } from "../services/listingService";
import "./EditListing.css";

const initialForm = {
  title: "",
  source_name: "",
  category: "",
  city: "",
  area: "",
  portions: "",
  estimated_weight_kg: "",
  food_type: "",
  prepared_at: "",
  safe_until: "",
  is_restricted: false,
};

const formatDateTime = (value) => {
  if (!value) return "";

  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60000;

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16);
};

function EditListing() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialForm);
  const [existingImage, setExistingImage] = useState("");
  const [newImage, setNewImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchListing = async () => {
      try {
        setLoading(true);

        const listing = await getListingForEdit(id);

        if (!listing) {
  setError("You are not authorized to edit this listing. Only the owner can edit their donation.");
  return;
}

        if (listing.status !== "listed") {
          setError("Only active, unclaimed listings can be edited.");
          return;
        }

        setFormData({
          title: listing.title || "",
          source_name: listing.source_name || "",
          category: listing.category || "",
          city: listing.city || "",
          area: listing.area || "",
          portions: listing.portions || "",
          estimated_weight_kg: listing.estimated_weight_kg || "",
          food_type: listing.food_type || "",
          prepared_at: formatDateTime(listing.prepared_at),
          safe_until: formatDateTime(listing.safe_until),
          is_restricted: listing.is_restricted || false,
        });

        setExistingImage(listing.imageUrl || "");
        setImagePreview(listing.imageUrl || "");
      } catch (err) {
        setError("This listing is unavailable or you don't have permission to edit it."
);
      } finally {
        setLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be below 5 MB.");
      return;
    }

    setError("");
    setNewImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (
      new Date(formData.safe_until) <=
      new Date(formData.prepared_at)
    ) {
      setError("Safe until time must be after prepared time.");
      return;
    }

    try {
      setSaving(true);

      const payload = new FormData();

      Object.entries(formData).forEach(([key, value]) => {
        if (key === "is_restricted") {
          payload.append(key, String(value));
        } else if (key === "prepared_at" || key === "safe_until") {
          payload.append(key, new Date(value).toISOString());
        } else {
          payload.append(key, value);
        }
      });

      if (newImage) {
        payload.append("image_file", newImage);
      }

      await updateListing(id, payload);

      setSuccess("Your food listing has been updated successfully.");

      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const data = err.data;

      if (data && typeof data === "object") {
        const messages = Object.entries(data)
          .map(([field, value]) => {
            const message = Array.isArray(value)
              ? value.join(", ")
              : String(value);

            return `${field}: ${message}`;
          })
          .join(" | ");

        setError(messages || err.message);
      } else {
        setError(err.message || "Unable to update listing.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="edit-loading">
        <div className="edit-spinner"></div>
        <p>Loading listing details...</p>
      </div>
    );
  }

  if (error && !formData.title) {
    return (
      <div className="edit-error-page">
        <h2>Unable to open listing</h2>
        <p>{error}</p>
        <Link to="/donor/listings">Back to My Listings</Link>
      </div>
    );
  }

  return (
    <div className="edit-dashboard">
      <div className="edit-header">
        <div>
          <div className="edit-breadcrumb">
            <Link to="/donor/listings">My Listings</Link>
            <span>/</span>
            <span>Edit Listing</span>
          </div>

          <h1>Edit Food Listing</h1>
          <p>Update your donation details and food availability.</p>
        </div>

        <Link to="/donor/listings" className="edit-back-btn">
          ← Back to Listings
        </Link>
      </div>

      {success && (
        <div className="edit-success-message">
          <span>✓</span>
          <div>
            <strong>Changes saved successfully</strong>
            <p>{success}</p>
          </div>
          <button onClick={() => navigate("/donor/listings")}>
            View Listings →
          </button>
        </div>
      )}

      {error && (
        <div className="edit-error-message">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="edit-layout">
          <div className="edit-main">

            <section className="edit-card">
              <div className="edit-card-heading">
                <div className="edit-icon">🍱</div>
                <div>
                  <h2>Food Information</h2>
                  <p>Basic information about your donation.</p>
                </div>
              </div>

              <div className="edit-grid">
                <div className="edit-field full-width">
                  <label>Food Title *</label>
                  <input
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Fresh Vegetable Meals"
                  />
                </div>

                <div className="edit-field">
                  <label>Source Name *</label>
                  <input
                    name="source_name"
                    value={formData.source_name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="edit-field">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select category</option>
                    {[
                      "Prepared Meals",
                      "Packaged Food",
                      "Fresh Produce",
                      "Grains & Staples",
                      "Bakery",
                    ].map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="edit-field">
                  <label>Food Type *</label>
                  <select
                    name="food_type"
                    value={formData.food_type}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select food type</option>
                    <option value="Veg">Vegetarian</option>
                    <option value="Non-Veg">Non-Vegetarian</option>
                    <option value="Jain">Jain</option>
                  </select>
                </div>
              </div>
            </section>

            <section className="edit-card">
              <div className="edit-card-heading">
                <div className="edit-icon">📍</div>
                <div>
                  <h2>Location Details</h2>
                  <p>Where can NGOs collect the donation?</p>
                </div>
              </div>

              <div className="edit-grid">
                <div className="edit-field">
                  <label>City *</label>
                  <input
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="edit-field">
                  <label>Area *</label>
                  <input
                    name="area"
                    value={formData.area}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </section>

            <section className="edit-card">
              <div className="edit-card-heading">
                <div className="edit-icon">📦</div>
                <div>
                  <h2>Quantity & Availability</h2>
                  <p>Update the quantity and food safety timings.</p>
                </div>
              </div>

              <div className="edit-grid">
                <div className="edit-field">
                  <label>Portions *</label>
                  <input
                    type="number"
                    name="portions"
                    min="1"
                    value={formData.portions}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="edit-field">
                  <label>Estimated Weight (kg) *</label>
                  <input
                    type="number"
                    name="estimated_weight_kg"
                    min="0.1"
                    step="0.1"
                    value={formData.estimated_weight_kg}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="edit-field">
                  <label>Prepared At *</label>
                  <input
                    type="datetime-local"
                    name="prepared_at"
                    value={formData.prepared_at}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="edit-field">
                  <label>Safe Until *</label>
                  <input
                    type="datetime-local"
                    name="safe_until"
                    value={formData.safe_until}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>
            </section>

            <section className="edit-card">
              <div className="edit-card-heading">
                <div className="edit-icon">🔒</div>
                <div>
                  <h2>Food Access</h2>
                  <p>Manage access to this food listing.</p>
                </div>
              </div>

              <label className="edit-toggle-row">
                <div>
                  <strong>Restricted Food</strong>
                  <p>Only licensed NGOs can access restricted listings.</p>
                </div>

                <input
                  type="checkbox"
                  name="is_restricted"
                  checked={formData.is_restricted}
                  onChange={handleChange}
                />
              </label>
            </section>
          </div>

          <aside className="edit-sidebar">
            <section className="edit-card image-card">
              <div className="edit-card-heading">
                <div>
                  <h2>Food Image</h2>
                  <p>Update your listing photo.</p>
                </div>
              </div>

              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Food preview"
                  className="edit-image-preview"
                />
              ) : (
                <div className="edit-image-placeholder">
                  <span>📷</span>
                  <p>No image available</p>
                </div>
              )}

              <label className="edit-upload-btn">
                Change Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
              </label>

              <small>JPG, PNG or WebP. Maximum 5 MB.</small>

              {newImage && (
                <p className="edit-image-selected">
                  ✓ {newImage.name}
                </p>
              )}
            </section>

            <section className="edit-info-card">
              <h3>Food Safety Reminder</h3>
              <p>
                Make sure the prepared time and safe-until time
                accurately represent the food's safety window.
              </p>
            </section>
          </aside>
        </div>

        <div className="edit-form-actions">
          <button
            type="button"
            className="edit-cancel-btn"
            onClick={() => navigate("/donor/listings")}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="edit-save-btn"
            disabled={saving}
          >
            {saving ? "Saving Changes..." : "Save Changes →"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default EditListing;