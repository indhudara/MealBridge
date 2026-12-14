import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import "./PostFood.css";

function PostFood() {
const navigate = useNavigate();

const [formData, setFormData] = useState({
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
});

const [imageFile, setImageFile] = useState(null);
const [preview, setPreview] = useState("");
const [loading, setLoading] = useState(false);
const [error, setError] = useState("");
const [success, setSuccess] = useState("");

useEffect(() => {
if (!imageFile) {
setPreview("");
return;
}

const imageUrl = URL.createObjectURL(imageFile);
setPreview(imageUrl);

return () => URL.revokeObjectURL(imageUrl);

}, [imageFile]);

const handleChange = (e) => {
const { name, value, type, checked } = e.target;

setFormData((prev) => ({
  ...prev,
  [name]: type === "checkbox" ? checked : value,
}));

setError("");

};

const handleImageChange = (e) => {
const file = e.target.files[0];

if (!file) return;

if (!file.type.startsWith("image/")) {
  setError("Please select a valid image.");
  e.target.value = "";
  return;
}

if (file.size > 5 * 1024 * 1024) {
  setError("Image size must be less than 5 MB.");
  e.target.value = "";
  return;
}

setError("");
setImageFile(file);

};

const handleSubmit = async (e) => {
e.preventDefault();

setError("");
setSuccess("");

// Required field validation
const requiredFields = [
  "title",
  "source_name",
  "category",
  "city",
  "area",
  "portions",
  "estimated_weight_kg",
  "food_type",
  "prepared_at",
  "safe_until",
];

const emptyField = requiredFields.find(
  (field) => !String(formData[field]).trim()
);

if (emptyField) {
  setError(`${emptyField.replaceAll("_", " ")} is required.`);
  return;
}

// Portions validation
if (!Number.isFinite(Number(formData.portions)) ||
    Number(formData.portions) <= 0 ||
    !Number.isInteger(Number(formData.portions))) {
  setError("Please enter a valid number of portions (1 or more).");
  return;
}

// Weight validation
if (
  !Number.isFinite(Number(formData.estimated_weight_kg)) ||
  Number(formData.estimated_weight_kg) <= 0
) {
  setError("Estimated weight must be greater than 0.");
  return;
}

// Date validation
const preparedAt = new Date(formData.prepared_at).getTime();
const safeUntil = new Date(formData.safe_until).getTime();

if (!Number.isFinite(preparedAt) || !Number.isFinite(safeUntil)) {
  setError("Please enter valid preparation and expiry dates.");
  return;
}

if (safeUntil <= preparedAt) {
  setError("Safe until must be later than prepared at.");
  return;
}

// Image validation
if (!imageFile) {
  setError("Please upload a food image.");
  return;
}

setLoading(true);

try {
  const data = new FormData();

  Object.entries(formData).forEach(([key, value]) => {
    data.append(key, value);
  });

  data.set("portions", Number(formData.portions));

  data.set(
    "estimated_weight_kg",
    Number(formData.estimated_weight_kg)
  );

  data.set(
    "prepared_at",
    new Date(formData.prepared_at).toISOString()
  );

  data.set(
    "safe_until",
    new Date(formData.safe_until).toISOString()
  );

  data.append("image_file", imageFile);

  await apiFetch("/listings/", {
    method: "POST",
    body: data,
  });

  setSuccess("Food listing posted successfully! 🎉");
} catch (err) {
  const responseData = err.data;

  if (responseData && typeof responseData === "object") {
    setError(
      Object.entries(responseData)
        .map(([field, messages]) =>
          `${field}: ${
            Array.isArray(messages)
              ? messages.join(", ")
              : messages
          }`
        )
        .join(" | ")
    );
  } else {
    setError(err.message || "Unable to create listing.");
  }
} finally {
  setLoading(false);
}

};

return (
<div className="post-food-container">
<form
     className="post-food-form"
     onSubmit={handleSubmit}
     noValidate
   >
<header>
<h1>Post food</h1>
<p>Share surplus food with people who need it.</p>
</header>

    <section>
      <h2>Food details</h2>

      <div className="field-grid">
        <label className="field wide">
          <span>Food title</span>
          <input
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Vegetable biryani"
            required
          />
        </label>

        <label className="field">
          <span>Category</span>
          <select
            name="category"
            value={formData.category}
            onChange={handleChange}
            required
          >
            <option value="">Select category</option>
            <option value="Prepared Meals">Prepared Meals</option>
            <option value="Packaged Food">Packaged Food</option>
            <option value="Fresh Produce">Fresh Produce</option>
            <option value="Grains & Staples">Grains & Staples</option>
            <option value="Bakery">Bakery</option>
          </select>
        </label>

        <label className="field">
          <span>Food type</span>
          <select
            name="food_type"
            value={formData.food_type}
            onChange={handleChange}
            required
          >
            <option value="">Select food type</option>
            <option value="Veg">Veg</option>
            <option value="Non-Veg">Non-Veg</option>
            <option value="Jain">Jain</option>
          </select>
        </label>

        <label className="field">
          <span>Number of portions</span>
          <input
            name="portions"
            value={formData.portions}
            onChange={handleChange}
            type="number"
            min="1"
            required
          />
        </label>

        <label className="field">
          <span>Estimated weight (kg)</span>
          <input
            name="estimated_weight_kg"
            value={formData.estimated_weight_kg}
            onChange={handleChange}
            type="number"
            min="0.01"
            step="0.01"
            required
          />
        </label>
      </div>
    </section>

    <section>
      <h2>Pickup location</h2>

      <div className="field-grid">
        <label className="field wide">
          <span>Source name</span>
          <input
            name="source_name"
            value={formData.source_name}
            onChange={handleChange}
            placeholder="Restaurant, canteen or hostel"
            required
          />
        </label>

        <label className="field">
          <span>City</span>
          <input
            name="city"
            value={formData.city}
            onChange={handleChange}
            required
          />
        </label>

        <label className="field">
          <span>Area</span>
          <input
            name="area"
            value={formData.area}
            onChange={handleChange}
            required
          />
        </label>
      </div>
    </section>

    <section>
      <h2>Safety and photo</h2>

      <div className="field-grid">
        <label className="field">
          <span>Prepared at</span>
          <input
            name="prepared_at"
            value={formData.prepared_at}
            onChange={handleChange}
            type="datetime-local"
            required
          />
        </label>

        <label className="field">
          <span>Safe until</span>
          <input
            name="safe_until"
            value={formData.safe_until}
            onChange={handleChange}
            type="datetime-local"
            min={formData.prepared_at}
            required
          />
        </label>

        <label className="field wide">
          <span>Food photo (max 5 MB)</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            required
          />
        </label>

        {preview && (
          <img
            className="image-preview wide"
            src={preview}
            alt="Selected food preview"
          />
        )}

        <label className="restricted-label wide">
          <input
            type="checkbox"
            name="is_restricted"
            checked={formData.is_restricted}
            onChange={handleChange}
          />
          Restricted food (only licensed NGOs can claim it)
        </label>
      </div>
    </section>

    {error && (
      <div className="post-food-error" role="alert">
        {error}
      </div>
    )}

    <button
      type="submit"
      className="submit-btn"
      disabled={loading}
    >
      {loading ? "Posting..." : "Post food"}
    </button>
  </form>

  {success && (
    <div className="success-overlay">
      <div className="success-modal">
        <div className="success-icon">✓</div>
        <h2>Food posted successfully</h2>
        <p>Your food donation is now available.</p>

        <button
          type="button"
          onClick={() => navigate("/donor/listings")}
        >
          View listings
        </button>

        <button
          type="button"
          className="post-another-btn"
          onClick={() => window.location.reload()}
        >
          Post another
        </button>
      </div>
    </div>
  )}
</div>

);
}

export default PostFood;