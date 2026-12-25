import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ImagePlus, MapPin, X, AlertCircle } from "lucide-react";
import API from "../api/axios";
import Navbar from "../components/Navbar";

const inputClass =
  "w-full min-w-0 px-4 py-3 border border-gray-300 rounded-xl text-base sm:text-sm text-gray-900 placeholder:text-gray-400 bg-white transition focus:outline-none focus:ring-4 focus:ring-rose-100 focus:border-rose-400";

const labelClass = "block text-sm font-semibold mb-1.5 text-gray-800";

const cardClass = "bg-white border border-gray-200 rounded-2xl p-4 sm:p-6 lg:p-7 shadow-sm";

const MAX_DESC = 500;

const SectionTitle = ({ number, title, hint }) => (
  <div className="flex items-start gap-3 mb-5">
    <span className="shrink-0 w-8 h-8 rounded-full bg-rose-50 text-rose-600 text-sm font-bold flex items-center justify-center">
      {number}
    </span>
    <div>
      <h2 className="text-lg font-bold leading-8">{title}</h2>
      <p className="text-sm text-gray-500">{hint}</p>
    </div>
  </div>
);

const NewListing = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    country: "",
    location: "",
  });

  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Free the preview URL when it changes / on unmount
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "description" && value.length > MAX_DESC) return;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const setFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file (PNG, JPG or WEBP).");
      return;
    }
    setError(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    setFile(e.dataTransfer.files?.[0]);
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => data.append(key, value));
      if (imageFile) data.append("image", imageFile);

      const res = await API.post("/listings", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const newId = res.data?._id || res.data?.data?._id;
      navigate(newId ? `/listings/${newId}` : "/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Could not publish your listing. Check the details and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const previewPlace = [formData.location, formData.country].filter(Boolean).join(", ");

  const field = (name, label, props) => (
    <div>
      <label htmlFor={name} className={labelClass}>{label}</label>
      <input
        id={name}
        name={name}
        required
        value={formData[name]}
        onChange={handleChange}
        className={inputClass}
        {...props}
      />
    </div>
  );

  return (
    <div className="bg-gray-50 text-gray-900 flex flex-col">
      <Navbar />

      <main className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <header className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight">
            Create a new listing
          </h1>
          <p className="mt-2 text-sm sm:text-base text-gray-500">
            Add your place’s details and a photo. Travelers will see it right after you publish.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6 lg:gap-8 items-start">
          <form onSubmit={handleSubmit} className={`${cardClass} min-w-0 space-y-6`}>
            <section>
              <SectionTitle number="1" title="About your place" hint="Give guests a clear first impression." />
              <div className="space-y-4">
                {field("title", "Title", { type: "text", placeholder: "Cozy beachfront villa in Goa" })}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="description" className="text-sm font-semibold text-gray-800">Description</label>
                    <span className="text-xs text-gray-500">{formData.description.length}/{MAX_DESC}</span>
                  </div>
                  <textarea
                    id="description"
                    name="description"
                    rows="5"
                    required
                    placeholder="What makes your space special? Mention amenities and nearby attractions."
                    value={formData.description}
                    onChange={handleChange}
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            </section>

            <section className="border-t border-gray-200 pt-6">
              <SectionTitle number="2" title="Cover photo" hint="A bright, wide photo works best." />
              {!imagePreview ? (
                <label
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center text-center w-full h-48 sm:h-56 px-4 border-2 border-dashed rounded-xl cursor-pointer transition focus-within:ring-4 focus-within:ring-rose-100 ${
                    dragging ? "border-rose-500 bg-rose-50" : "border-gray-300 hover:border-rose-400 hover:bg-rose-50/40"
                  }`}
                >
                  <ImagePlus className="w-10 h-10 mb-3 text-rose-500" />
                  <span className="text-sm font-semibold">Upload a photo</span>
                  <span className="mt-1 text-xs text-gray-500">Tap or drag and drop. PNG, JPG or WEBP</span>
                  <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0])} className="sr-only" />
                </label>
              ) : (
                <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-gray-100">
                  <img src={imagePreview} alt="Cover photo preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    aria-label="Remove photo"
                    className="absolute top-3 right-3 p-2.5 rounded-full bg-gray-900/70 hover:bg-gray-900 text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>

            <section className="border-t border-gray-200 pt-6">
              <SectionTitle number="3" title="Price and location" hint="Set your nightly rate and where you are." />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  {field("price", "Price per night (₹)", { type: "number", min: "1", inputMode: "numeric", placeholder: "1200" })}
                </div>
                {field("location", "City or area", { type: "text", placeholder: "Jodhpur, Rajasthan" })}
                {field("country", "Country", { type: "text", placeholder: "India" })}
              </div>
            </section>

            {error && (
              <div role="alert" className="flex items-start gap-2 p-3.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span className="flex-1 min-w-0 break-words">{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-[1fr_2fr] sm:flex sm:justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate("/")}
                className="h-12 px-6 border border-gray-300 bg-white hover:bg-gray-100 rounded-xl text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="h-12 px-8 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-sm font-semibold disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {loading ? "Publishing…" : "Publish listing"}
              </button>
            </div>
          </form>

          <aside className="w-full max-w-sm mx-auto lg:max-w-none lg:sticky lg:top-24">
            <p className="text-sm font-semibold text-gray-700 mb-3">How your listing will look</p>
            <article className="rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm">
              <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center">
                {imagePreview ? (
                  <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                ) : (
                  <ImagePlus className="w-10 h-10 text-gray-300" />
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-lg leading-snug line-clamp-2 break-words">
                  {formData.title || "Your listing title"}
                </h3>
                <p className="mt-1.5 flex items-center gap-1 text-sm text-gray-500">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{previewPlace || "City, Country"}</span>
                </p>
                <p className="mt-3 font-bold">
                  ₹{Number(formData.price || 0).toLocaleString("en-IN")}{" "}
                  <span className="text-sm font-normal text-gray-500">/ night</span>
                </p>
              </div>
            </article>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default NewListing;