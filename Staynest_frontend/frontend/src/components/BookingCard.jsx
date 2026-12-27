import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import API from "../api/axios";
import { AlertCircle } from "lucide-react";
import DualMonthCalendar from "./DualMonthCalendar";
import { addMonths, getNightsCount, startOfDay } from "../utils/dateUtils";

const inr = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const formatSelectedDate = (date) => {
  if (!date) return "Add date";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const BookingCard = ({ listing }) => {
  const [checkIn, setCheckIn] = useState(null);
  const [checkOut, setCheckOut] = useState(null);
  const [bookedIntervals, setBookedIntervals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [isOpen, setIsOpen] = useState(false);
  const [activeField, setActiveField] = useState(null); // "checkIn" | "checkOut" | null
  const [hoveredDate, setHoveredDate] = useState(null);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (!listing?._id) return;

    const fetchBookedDates = async () => {
      try {
        const res = await API.get(
          `/bookings/listing/${listing._id}/booked-dates`
        );
        const intervals = (res.data || []).map((b) => ({
          start: new Date(b.checkIn),
          end: new Date(b.checkOut),
        }));
        setBookedIntervals(intervals);
      } catch (err) {
        console.error("Failed to load booked dates:", err);
      }
    };

    fetchBookedDates();
  }, [listing?._id]);

  // Close on Escape and lock background scroll while modal is open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setActiveField(null);
        setHoveredDate(null);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const openCalendar = (field) => {
    const targetField = field === "checkOut" && !checkIn ? "checkIn" : field;

    if (checkIn) {
      const ci = startOfDay(checkIn);
      setViewMonth(new Date(ci.getFullYear(), ci.getMonth(), 1));
    } else {
      const now = new Date();
      setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    }

    setActiveField(targetField);
    setHoveredDate(null);
    setIsOpen(true);
    setErrorMessage("");
  };

  const closeCalendar = () => {
    setIsOpen(false);
    setActiveField(null);
    setHoveredDate(null);
  };

  const handleSwitchField = (field) => {
    const targetField = field === "checkOut" && !checkIn ? "checkIn" : field;
    setActiveField(targetField);
    setHoveredDate(null);
  };

  const handleSelectDate = (rawDate) => {
    const date = startOfDay(rawDate);
    setErrorMessage("");

    if (!checkIn || activeField === "checkIn") {
      setCheckIn(date);
      setCheckOut(null);
      setActiveField("checkOut");
      setHoveredDate(null);
      return;
    }

    if (date <= checkIn) {
      setCheckIn(date);
      setCheckOut(null);
      setActiveField("checkOut");
      setHoveredDate(null);
      return;
    }

    setCheckOut(date);
    setHoveredDate(null);
    setIsOpen(false);
    setActiveField(null);
  };

  const handleClearDates = () => {
    setCheckIn(null);
    setCheckOut(null);
    setHoveredDate(null);
    setActiveField("checkIn");
    setErrorMessage("");
  };

  const nights = getNightsCount(checkIn, checkOut);
  const pricePerNight = Number(listing?.price || 0);
  const subtotal = nights > 0 ? nights * pricePerNight : 0;
  const totalPrice = subtotal;

  const handleCheckout = async () => {
    const user = getStoredUser();
    if (!user) {
      setErrorMessage("Log in to reserve this stay.");
      return;
    }

    if (!checkIn || !checkOut) {
      setErrorMessage("Choose your check-in and check-out dates.");
      openCalendar(!checkIn ? "checkIn" : "checkOut");
      return;
    }

    if (checkOut <= checkIn) {
      setErrorMessage("Check-out date must be after check-in date.");
      return;
    }

    setLoading(true);
    setErrorMessage("");

    try {
      const res = await API.post("/bookings/create-checkout-session", {
        listingId: listing._id,
        checkIn,
        checkOut,
      });

      if (res.data?.url) {
        window.location.href = res.data.url;
      } else {
        setErrorMessage("Could not start the payment session. Try again.");
      }
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Could not start the payment session."
      );
    } finally {
      setLoading(false);
    }
  };

  const calendarModal =
    isOpen &&
    typeof document !== "undefined" &&
    createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/35 backdrop-blur-[2px]"
        onClick={closeCalendar}
        role="dialog"
        aria-modal="true"
        aria-label="Choose reservation dates"
      >
        <div
          className="w-full max-w-[360px] sm:max-w-[680px] max-h-[92vh] overflow-y-auto rounded-3xl"
          onClick={(e) => e.stopPropagation()}
        >
          <DualMonthCalendar
            checkIn={checkIn}
            checkOut={checkOut}
            activeField={activeField}
            onSwitchField={handleSwitchField}
            hoveredDate={hoveredDate}
            onHoverDate={setHoveredDate}
            onSelectDate={handleSelectDate}
            bookedIntervals={bookedIntervals}
            viewMonth={viewMonth}
            onPrevMonth={() => setViewMonth((m) => addMonths(m, -1))}
            onNextMonth={() => setViewMonth((m) => addMonths(m, 1))}
            onClearDates={handleClearDates}
            onClose={closeCalendar}
          />
        </div>
      </div>,
      document.body
    );

  return (
    <div className="w-full">
      {/* Compact Airbnb-style reservation card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-[0_6px_20px_rgba(0,0,0,0.08)]">
        {/* Price header */}
        <div className="flex items-baseline gap-1 mb-5">
          <span className="text-[22px] sm:text-2xl font-bold text-[#222222] tracking-tight">
            {inr(pricePerNight)}
          </span>
          <span className="text-sm sm:text-[15px] text-[#717171] font-normal">
            / night
          </span>
        </div>

        {/* Single rounded bordered container split into CHECK-IN & CHECK-OUT */}
        <div className="grid grid-cols-2 rounded-xl border border-gray-400 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => openCalendar("checkIn")}
            aria-expanded={isOpen && activeField === "checkIn"}
            className={`relative text-left px-3.5 py-2.5 sm:py-3 border-r border-gray-400 transition-colors cursor-pointer focus:outline-none ${
              isOpen && activeField === "checkIn"
                ? "ring-2 ring-inset ring-[#222222] rounded-l-xl bg-white z-10"
                : "hover:bg-gray-50"
            }`}
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] leading-tight">
              CHECK-IN
            </span>
            <span
              className={`block mt-0.5 text-[13px] sm:text-sm truncate ${
                checkIn
                  ? "font-medium text-[#222222]"
                  : "font-normal text-[#717171]"
              }`}
            >
              {formatSelectedDate(checkIn)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => openCalendar("checkOut")}
            aria-expanded={isOpen && activeField === "checkOut"}
            className={`relative text-left px-3.5 py-2.5 sm:py-3 transition-colors cursor-pointer focus:outline-none ${
              isOpen && activeField === "checkOut"
                ? "ring-2 ring-inset ring-[#222222] rounded-r-xl bg-white z-10"
                : "hover:bg-gray-50"
            }`}
          >
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#222222] leading-tight">
              CHECK-OUT
            </span>
            <span
              className={`block mt-0.5 text-[13px] sm:text-sm truncate ${
                checkOut
                  ? "font-medium text-[#222222]"
                  : "font-normal text-[#717171]"
              }`}
            >
              {formatSelectedDate(checkOut)}
            </span>
          </button>
        </div>

        {/* Validation / API error feedback */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Primary Reserve button */}
        <button
          type="button"
          disabled={loading}
          onClick={handleCheckout}
          className="mt-4 w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#E61E4D] via-[#E31C5F] to-[#D70466] hover:brightness-95 active:scale-[0.99] text-white font-semibold text-[15px] tracking-tight shadow-sm transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {loading ? "Processing…" : "Reserve stay"}
        </button>

        {/* Helper text */}
        <p className="mt-3 text-center text-xs sm:text-[13px] text-[#717171]">
          You won't be charged yet
        </p>

        {/* Itemized price breakdown (shown below button when both dates selected) */}
        {nights > 0 && (
          <div className="mt-5 pt-4 border-t border-gray-200 space-y-3 text-[15px]">
            <div className="flex items-center justify-between gap-3 text-[#222222]">
              <span className="underline decoration-gray-300 underline-offset-2">
                {inr(pricePerNight)} × {nights}{" "}
                {nights === 1 ? "night" : "nights"}
              </span>
              <span className="tabular-nums">{inr(subtotal)}</span>
            </div>

            <div className="pt-3 border-t border-gray-200 flex items-center justify-between gap-3 font-bold text-[#222222]">
              <span>Total</span>
              <span className="tabular-nums">{inr(totalPrice)}</span>
            </div>
          </div>
        )}
      </div>

      {calendarModal}
    </div>
  );
};

export default BookingCard;
