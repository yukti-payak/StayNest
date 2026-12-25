import React, { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import API from "../api/axios";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import {
  AlertCircle,
  Star,
  Trash2,
  Edit,
  Calendar as CalendarIcon,
  MapPin,
  Maximize2,
  ShieldCheck,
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

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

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

  // Booking state
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [bookedIntervals, setBookedIntervals] = useState([]);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingMessage, setBookingMessage] = useState("");

  // Review form state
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
    const fetchBookedDates = async () => {
      try {
        const res = await API.get(`/bookings/listing/${id}/booked-dates`);
        setBookedIntervals(
          res.data.map((b) => ({
            start: new Date(b.checkIn),
            end: new Date(b.checkOut),
          }))
        );
      } catch (err) {
        console.error("Failed to load booked dates.");
      }
    };
    fetchBookedDates();
  }, [id]);

  // Fullscreen image: close on Esc and lock page scroll while open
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

  // Price calculation
  const nights =
    checkIn && checkOut
      ? Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
      : 0;
  const basePrice = nights > 0 ? nights * Number(listing?.price || 0) : 0;
  const serviceFee = nights > 0 ? Math.round(basePrice * 0.08) : 0;
  const totalPrice = basePrice + serviceFee;

  const handleBooking = async () => {
    if (!user) {
      setBookingMessage("Log in to reserve this stay.");
      return;
    }
    if (!checkIn || !checkOut) {
      setBookingMessage("Choose your check-in and check-out dates.");
      return;
    }

    setBookingLoading(true);
    setBookingMessage("");
    try {
      const res = await API.post("/bookings/create-checkout-session", {
        listingId: listing._id,
        checkIn,
        checkOut,
      });
      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setBookingMessage("Could not start the payment session. Try again.");
      }
    } catch (err) {
      setBookingMessage(
        err.response?.data?.message || "Could not start the payment session."
      );
    } finally {
      setBookingLoading(false);
    }
  };

  // Map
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

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 animate-pulse">
          <div className="h-8 w-3/4 sm:w-1/2 bg-gray-100 rounded-lg mb-4" />
          <div className="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] bg-gray-100 rounded-2xl" />
        </main>
        <Footer />
      </div>
    );
  }

  /* ---------- Error ---------- */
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

  // While picking check-out, stop the range from crossing an existing booking
  const nextBooked =
    checkIn && !checkOut
      ? bookedIntervals.map((b) => b.start).filter((d) => d > checkIn).sort((a, b) => a - b)[0]
      : undefined;

  const shortDate = (d) =>
    d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Add date";

  const calendarCss = `
    .stay-cal.react-datepicker{display:block;width:100%;border:0;font-family:inherit}
    .stay-cal .react-datepicker__month-container{float:none;width:100%}
    .stay-cal .react-datepicker__header{background:#fff;border:0;padding:4px 0}
    .stay-cal .react-datepicker__current-month{font-size:.95rem;line-height:2rem}
    .stay-cal .react-datepicker__day-names,.stay-cal .react-datepicker__week{display:flex}
    .stay-cal .react-datepicker__month{margin:0}
    .stay-cal .react-datepicker__day-name,.stay-cal .react-datepicker__day{flex:1;margin:1px 0;line-height:2.4rem;width:auto}
    .stay-cal .react-datepicker__day-name{color:#6b7280;font-size:.75rem;line-height:2rem}
    .stay-cal .react-datepicker__day{border-radius:10px}
    .stay-cal .react-datepicker__day:hover{background:#ffe4e6}
    .stay-cal .react-datepicker__day--in-range,.stay-cal .react-datepicker__day--in-selecting-range{background:#ffe4e6;color:#9f1239}
    .stay-cal .react-datepicker__day--range-start,.stay-cal .react-datepicker__day--range-end,.stay-cal .react-datepicker__day--selected{background:#e11d48;color:#fff}
    .stay-cal .react-datepicker__day--disabled,.stay-cal .react-datepicker__day--excluded{color:#d1d5db;text-decoration:line-through;background:transparent}
    .stay-cal .react-datepicker__day--outside-month{visibility:hidden}
    .stay-cal .react-datepicker__navigation{top:6px}
  `;

  const heading = "text-lg sm:text-xl font-bold text-gray-900";
  const avatar = "shrink-0 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold";

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col">
      <style>{calendarCss}</style>
      <Navbar />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* Title */}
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

        {/* Photo */}
        <button
          type="button"
          onClick={() => setShowGalleryModal(true)}
          aria-label="View photo full screen"
          className="relative block w-full aspect-[4/3] sm:aspect-[16/9] lg:aspect-[21/9] rounded-2xl overflow-hidden bg-gray-100 cursor-zoom-in focus-visible:ring-2 focus-visible:ring-rose-400"
        >
          <img src={imageUrl} alt="" aria-hidden="true" onError={handleImageError} className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-60" />
          <img src={imageUrl} alt={listing.title} onError={handleImageError} className="absolute inset-0 w-full h-full object-contain" />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold shadow">
            <Maximize2 className="w-4 h-4" /> View full photo
          </span>
        </button>

        <div className="mt-6 lg:mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 lg:gap-12 items-start">
          {/* Details */}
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
              <p className="text-gray-700 leading-7 whitespace-pre-line break-words max-w-prose">{listing.description}</p>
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

          {/* Booking: above details on mobile, sticky sidebar on desktop */}
          <aside className="order-first lg:order-none w-full max-w-md mx-auto lg:max-w-none lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <div className="border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-lg shadow-gray-200/50">
              <p className="mb-4">
                <span className="text-2xl font-bold">{inr(listing.price)}</span>
                <span className="text-sm text-gray-500"> / night</span>
              </p>

              <div className="grid grid-cols-2 divide-x divide-gray-300 border border-gray-300 rounded-xl mb-2">
                {[["Check-in", checkIn], ["Check-out", checkOut]].map(([label, date]) => (
                  <div key={label} className="px-3 py-2">
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <CalendarIcon className="w-3.5 h-3.5" /> {label}
                    </span>
                    <span className={`text-sm font-semibold ${date ? "" : "text-gray-400"}`}>{shortDate(date)}</span>
                  </div>
                ))}
              </div>

              <DatePicker
                inline
                selectsRange
                selected={checkIn}
                startDate={checkIn}
                endDate={checkOut}
                minDate={new Date()}
                maxDate={nextBooked}
                excludeDateIntervals={bookedIntervals}
                calendarClassName="stay-cal"
                onChange={([start, end]) => {
                  setCheckIn(start);
                  setCheckOut(end && end > start ? end : null);
                  setBookingMessage("");
                }}
              />

              {checkIn && (
                <button type="button" onClick={() => { setCheckIn(null); setCheckOut(null); }} className="block ml-auto py-2 text-sm font-semibold underline">
                  Clear dates
                </button>
              )}

              {nights > 0 && (
                <div className="my-3 space-y-2 text-sm text-gray-600 border-t border-gray-200 pt-3">
                  <div className="flex justify-between gap-3">
                    <span>{inr(listing.price)} × {nights} {nights === 1 ? "night" : "nights"}</span>
                    <span>{inr(basePrice)}</span>
                  </div>
                  <div className="flex justify-between"><span>Service fee</span><span>{inr(serviceFee)}</span></div>
                  <div className="flex justify-between font-bold text-base text-gray-900 border-t border-gray-200 pt-2">
                    <span>Total</span><span>{inr(totalPrice)}</span>
                  </div>
                </div>
              )}

              {bookingMessage && (
                <p role="alert" className="my-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{bookingMessage}</p>
              )}

              <button type="button" onClick={handleBooking} disabled={bookingLoading} className="mt-2 w-full py-3.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-xl disabled:opacity-70">
                {bookingLoading ? "Processing…" : "Reserve stay"}
              </button>
              <p className="mt-3 flex justify-center items-center gap-1.5 text-xs text-gray-500">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> You won't be charged yet
              </p>
            </div>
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