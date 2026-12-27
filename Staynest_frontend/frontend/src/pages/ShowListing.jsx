import React, { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import API from "../api/axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import BookingCard from "../components/BookingCard";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  AlertCircle,
  Star,
  Trash2,
  Edit,
  MapPin,
  Maximize2,
  X,
} from "lucide-react";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e";

const escapeHtml = (str = "") =>
  String(str).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);

const ShowListing = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const storedUser = localStorage.getItem("user");
  const user = storedUser ? JSON.parse(storedUser) : null;

  useEffect(() => {
    const fetchListing = async () => {
      try {
        const res = await API.get(`/listings/${id}`);
        setListing(res.data.data || res.data);
      } catch (err) {
        setError("This listing was not found, or the server is unavailable.");
      } finally {
        setLoading(false);
      }
    };
    fetchListing();
  }, [id]);

  useEffect(() => {
    if (!showGalleryModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowGalleryModal(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [showGalleryModal]);

  useEffect(() => {
    if (!listing || !mapContainerRef.current) return;

    mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || "";
    const coordinates = listing.geometry?.coordinates || [77.209, 28.6139];

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: coordinates,
      zoom: 12,
      scrollZoom: false,
    });
    mapRef.current = map;
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    new mapboxgl.Marker({ color: "#e11d48" })
      .setLngLat(coordinates)
      .setPopup(
        new mapboxgl.Popup({ offset: 25 }).setHTML(
          `<div style="padding:4px 2px;">
            <h4 style="font-weight:700;margin:0 0 2px;font-size:13px;">${escapeHtml(listing.title)}</h4>
            <p style="font-size:11px;color:#666;margin:0;">Exact location is shared after booking</p>
          </div>`
        )
      )
      .addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [listing]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this listing? This action cannot be undone.")) return;
    setDeleting(true);
    try {
      await API.delete(`/listings/${id}`);
      navigate("/");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete listing.");
    } finally {
      setDeleting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError("Write a few words about your stay before posting.");
      return;
    }
    setSubmittingReview(true);
    setReviewError("");
    try {
      const res = await API.post(`/listings/${id}/reviews`, { rating, comment });
      const addedReview = res.data.review;
      setListing((prev) => ({
        ...prev,
        reviews: [...(prev.reviews || []), addedReview],
      }));
      setComment("");
      setRating(5);
    } catch (err) {
      setReviewError(
        err.response?.data?.message || "Could not post your review. Try again."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await API.delete(`/listings/${id}/reviews/${reviewId}`);
      setListing((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((rev) => rev._id !== reviewId),
      }));
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete review.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-pulse">
          <div className="h-8 w-3/4 sm:w-1/2 bg-gray-100 rounded-lg mb-4" />
          <div className="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[16/7] max-h-[520px] bg-gray-100 rounded-xl sm:rounded-2xl" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <Navbar />
        <main className="flex-1 w-full max-w-md mx-auto px-6 py-24 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Listing unavailable</h2>
          <p className="text-gray-600 text-sm mb-6">{error}</p>
          <Link to="/" className="inline-block bg-rose-500 hover:bg-rose-600 text-white px-6 py-3 rounded-xl font-semibold text-sm">
            Back to explore
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const imageUrl =
    typeof listing.image === "string" ? listing.image || FALLBACK_IMAGE : listing.image?.url || FALLBACK_IMAGE;

  const handleImageError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_IMAGE;
  };

  const isOwner =
    user && listing.owner && (user._id === listing.owner._id || user._id === listing.owner);

  const ownerName =
    (typeof listing.owner === "object" &&
      (listing.owner?.username || listing.owner?.name || listing.owner?.email)) ||
    "Verified host";

  const reviews = listing.reviews || [];
  const averageRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : null;
  const reviewCount = `${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;

  const place = [listing.location, listing.country]
    .filter(Boolean)
    .filter((v, i, a) => i === 0 || v.trim().toLowerCase() !== a[0].trim().toLowerCase())
    .join(", ");

  const heading = "text-lg sm:text-xl font-bold text-gray-900";
  const avatar = "shrink-0 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold";

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-12 sm:pb-16">
        <header className="mb-4 sm:mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight break-words">
              {listing.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
              {averageRating && (
                <span className="inline-flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <b className="text-gray-900">{averageRating}</b> ({reviewCount})
                </span>
              )}
              {place && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-rose-500" />
                  {place}
                </span>
              )}
            </div>
          </div>

          {isOwner && (
            <div className="flex gap-2 shrink-0">
              <Link to={`/listings/${id}/edit`} className="flex-1 inline-flex justify-center items-center gap-1.5 px-4 py-2.5 border border-gray-300 rounded-xl text-sm font-semibold hover:bg-gray-50">
                <Edit className="w-4 h-4" /> Edit
              </Link>
              <button type="button" onClick={handleDelete} disabled={deleting} className="flex-1 inline-flex justify-center items-center gap-1.5 px-4 py-2.5 border border-rose-200 text-rose-700 rounded-xl text-sm font-semibold hover:bg-rose-50 disabled:opacity-50">
                <Trash2 className="w-4 h-4" /> {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          )}
        </header>

        <button
          type="button"
          onClick={() => setShowGalleryModal(true)}
          aria-label="View photo full screen"
          className="group relative block w-full aspect-[4/3] sm:aspect-[16/9] lg:aspect-[16/7] max-h-[520px] rounded-xl sm:rounded-2xl overflow-hidden bg-gray-100 shadow-sm cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <img
            src={imageUrl}
            alt={listing.title}
            onError={handleImageError}
            className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 to-transparent"
          />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white/95 hover:bg-white text-gray-900 border border-black/10 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow-sm backdrop-blur-sm transition-colors">
            <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>View full photo</span>
          </span>
        </button>

        <div className="mt-6 sm:mt-8 lg:mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
          <div className="min-w-0 divide-y divide-gray-200">
            <section className="pb-6 flex items-center gap-4">
              <div className={`${avatar} w-12 h-12 text-lg`}>{ownerName.charAt(0).toUpperCase()}</div>
              <div className="min-w-0">
                <h2 className={`${heading} break-words`}>Hosted by {ownerName}</h2>
                <p className="text-sm text-gray-500">{place}</p>
              </div>
            </section>

            <section className="py-6">
              <h2 className={`${heading} mb-3`}>About this space</h2>
              <p className="text-gray-700 leading-7 whitespace-pre-line break-words">{listing.description}</p>
            </section>

            <section className="py-6">
              <h2 className={`${heading} mb-4`}>Where you'll be</h2>
              <div ref={mapContainerRef} className="w-full h-64 sm:h-96 rounded-2xl overflow-hidden border border-gray-200" />
            </section>

            <section className="pt-6">
              <h2 className={`${heading} mb-4`}>
                {averageRating ? `${averageRating} stars from ${reviewCount}` : "Guest reviews"}
              </h2>

              {reviews.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {reviews.map((rev) => {
                    const mine = user && rev.author && (user._id === rev.author._id || user._id === rev.author);
                    const name = rev.author?.username || rev.author?.name || "Guest";
                    return (
                      <article key={rev._id} className="min-w-0 border border-gray-200 rounded-2xl p-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`${avatar} w-9 h-9 text-sm`}>{name.charAt(0).toUpperCase()}</div>
                          <span className="flex-1 truncate font-semibold text-sm">{name}</span>
                          <span className="inline-flex items-center gap-1 text-sm font-semibold">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-400" /> {rev.rating}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 leading-6 break-words">{rev.comment}</p>
                        {mine && (
                          <button type="button" onClick={() => handleDeleteReview(rev._id)} className="mt-2 inline-flex items-center gap-1 py-1 text-xs font-semibold text-rose-600">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-gray-500 mb-6">No reviews yet. Be the first to review this stay.</p>
              )}

              {user ? (
                <form onSubmit={handleReviewSubmit} className="bg-gray-50 rounded-2xl p-4 sm:p-6 space-y-3">
                  <h3 className="font-bold">Leave a review</h3>
                  {reviewError && <p role="alert" className="text-sm text-rose-700">{reviewError}</p>}
                  <div className="flex" role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1.5"
                      >
                        <Star className={`w-7 h-7 ${star <= (hoverRating || rating) ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows="4"
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="What did you like about your stay?"
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl text-base sm:text-sm resize-none focus:outline-none focus:ring-4 focus:ring-rose-100 focus:border-rose-400"
                  />
                  <button type="submit" disabled={submittingReview} className="w-full sm:w-auto px-6 py-3 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50">
                    {submittingReview ? "Posting…" : "Post review"}
                  </button>
                </form>
              ) : (
                <p className="text-sm text-gray-600">
                  <Link to="/login" className="font-semibold text-rose-600 underline">Log in</Link> to share your experience.
                </p>
              )}
            </section>
          </div>

          <aside className="order-first lg:order-none w-full lg:sticky lg:top-24">
            <BookingCard listing={listing} />
          </aside>
        </div>
      </main>

      {showGalleryModal && (
        <div
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4 sm:p-8"
          onClick={() => setShowGalleryModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${listing.title} photo`}
        >
          <button type="button" onClick={() => setShowGalleryModal(false)} aria-label="Close" className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/25 text-white">
            <X className="w-5 h-5" />
          </button>
          <img src={imageUrl} alt={listing.title} onClick={(e) => e.stopPropagation()} onError={handleImageError} className="max-w-full max-h-full object-contain rounded-lg" />
        </div>
      )}
    </div>
  );
};

export default ShowListing;