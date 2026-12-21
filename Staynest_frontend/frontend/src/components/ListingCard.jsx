import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, MapPin } from "lucide-react";
import API from "../api/axios";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=60";

const getToken = () => {
  const token = localStorage.getItem("token");
  if (token && token !== "undefined") return token;
  try {
    const stored = JSON.parse(localStorage.getItem("user"))?.token;
    return stored && stored !== "undefined" ? stored : null;
  } catch {
    return null;
  }
};

// Trims stray spaces ("Udaipur , India") and avoids "Costa Rica, Costa Rica"
const formatPlace = (location, country) => {
  const city = location?.trim();
  const nation = country?.trim();
  if (city && nation && city.toLowerCase() !== nation.toLowerCase()) {
    return `${city}, ${nation}`;
  }
  return city || nation || "";
};

const ListingCard = ({ listing, initialWishlisted = false }) => {
  const [isWishlisted, setIsWishlisted] = useState(initialWishlisted);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Stay in sync if the wishlist loads after the card renders
  useEffect(() => setIsWishlisted(initialWishlisted), [initialWishlisted]);

  const handleWishlistToggle = async () => {
    if (!getToken()) {
      navigate("/login");
      return;
    }

    // Optimistic update, rolled back on failure
    setLoading(true);
    setIsWishlisted((prev) => !prev);
    try {
      const res = await API.post("/wishlist/toggle", { listingId: listing._id });
      if (!res.data.success) setIsWishlisted((prev) => !prev);
    } catch (err) {
      setIsWishlisted((prev) => !prev);
      console.error("Wishlist toggle error:", err.response?.data || err.message);
      if (err.response?.status === 401) {
        alert("Your session expired. Please log in again.");
        navigate("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const place = formatPlace(listing.location, listing.country);
  const imageUrl =
    (typeof listing.image === "string" ? listing.image : listing.image?.url) ||
    FALLBACK_IMAGE;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition duration-300 hover:border-gray-300 hover:shadow-xl hover:shadow-gray-900/10">
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
        />
      </div>

      <button
        type="button"
        onClick={handleWishlistToggle}
        disabled={loading}
        aria-pressed={isWishlisted}
        aria-label={`Save ${listing.title} to wishlist`}
        className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 shadow-md transition hover:scale-105 active:scale-95 disabled:cursor-wait focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
      >
        <Heart
          className={`h-5 w-5 transition-colors ${
            isWishlisted ? "fill-rose-500 text-rose-500" : "text-gray-700"
          }`}
        />
      </button>

      <div className="flex flex-1 flex-col p-4">
        <h3
          title={listing.title}
          className="line-clamp-2 text-base font-semibold leading-snug text-gray-900"
        >
          {/* The stretched ::after makes the whole card clickable */}
          <Link
            to={`/listings/${listing._id}`}
            className="focus:outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-rose-500"
          >
            {listing.title}
          </Link>
        </h3>

        {place && (
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-gray-500">
            <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{place}</span>
          </p>
        )}

        <div className="mt-auto pt-4">
          <p className="border-t border-gray-100 pt-3 text-sm text-gray-500">
            <span className="text-lg font-bold tabular-nums text-gray-900">
              &#8377;{Number(listing.price || 0).toLocaleString("en-IN")}
            </span>{" "}
            / night
          </p>
        </div>
      </div>
    </article>
  );
};

export default ListingCard;