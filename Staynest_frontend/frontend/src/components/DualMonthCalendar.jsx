import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  addMonths,
  getNightsCount,
  isSameDay,
  startOfDay,
} from "../utils/dateUtils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const getMonthGrid = (monthDate) => {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
};

const formatMonthTitle = (date) =>
  date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

const formatCompactDate = (date) =>
  date
    ? date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Add date";

const DualMonthCalendar = ({
  checkIn,
  checkOut,
  activeField,
  onSwitchField,
  hoveredDate,
  onHoverDate,
  onSelectDate,
  bookedIntervals,
  viewMonth,
  onPrevMonth,
  onNextMonth,
  onClearDates,
  onClose,
}) => {
  const today = useMemo(() => startOfDay(new Date()), []);
  const minViewMonth = useMemo(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
    [today]
  );

  const canGoPrev = viewMonth > minViewMonth;
  const secondMonth = useMemo(() => addMonths(viewMonth, 1), [viewMonth]);

  const normalizedCheckIn = useMemo(() => startOfDay(checkIn), [checkIn]);
  const normalizedCheckOut = useMemo(() => startOfDay(checkOut), [checkOut]);
  const normalizedHovered = useMemo(() => startOfDay(hoveredDate), [hoveredDate]);

  // Earliest booked start strictly after check-in (matches existing ShowListing logic)
  const nextBooked = useMemo(() => {
    if (!normalizedCheckIn || normalizedCheckOut) return null;
    if (activeField !== "checkOut") return null;

    return (
      bookedIntervals
        .map((b) => startOfDay(b.start))
        .filter((d) => d && d > normalizedCheckIn)
        .sort((a, b) => a - b)[0] || null
    );
  }, [bookedIntervals, normalizedCheckIn, normalizedCheckOut, activeField]);

  const isDateBooked = (date) =>
    bookedIntervals.some(({ start, end }) => {
      const s = startOfDay(start);
      const e = startOfDay(end);
      return s && e && date >= s && date <= e;
    });

  const isDateDisabled = (date) => {
    if (date < today) return true;
    if (isDateBooked(date)) return true;
    if (nextBooked && date > nextBooked) return true;
    return false;
  };

  // Range preview while hovering after selecting check-in
  const isPreviewing = Boolean(
    normalizedCheckIn &&
      !normalizedCheckOut &&
      activeField === "checkOut" &&
      normalizedHovered &&
      normalizedHovered > normalizedCheckIn &&
      !isDateDisabled(normalizedHovered)
  );

  const rangeStart = normalizedCheckIn;
  const rangeEnd = normalizedCheckOut || (isPreviewing ? normalizedHovered : null);
  const hasSpan = Boolean(rangeStart && rangeEnd && rangeEnd > rangeStart);

  const nights = getNightsCount(normalizedCheckIn, normalizedCheckOut);

  let headerTitle = "Select dates";
  let headerSubtitle = "Add your travel dates for exact pricing";
  if (nights > 0) {
    headerTitle = `${nights} ${nights === 1 ? "night" : "nights"}`;
    headerSubtitle = `${formatCompactDate(normalizedCheckIn)} – ${formatCompactDate(
      normalizedCheckOut
    )}`;
  } else if (normalizedCheckIn && !normalizedCheckOut) {
    headerTitle = "Select check-out date";
    headerSubtitle = "Choose an available date after check-in";
  } else {
    headerTitle =
      activeField === "checkOut" ? "Select check-out date" : "Select check-in date";
  }

  const renderMonth = (monthDate, index) => {
    const cells = getMonthGrid(monthDate);

    return (
      <div
        key={`${monthDate.getFullYear()}-${monthDate.getMonth()}`}
        className={index === 1 ? "hidden sm:block" : "block"}
      >
        <div className="flex items-center justify-center h-9 mb-2">
          <h3 className="text-[15px] font-semibold text-[#222222] tracking-tight">
            {formatMonthTitle(monthDate)}
          </h3>
        </div>

        <div className="grid grid-cols-7 mb-1">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="h-8 flex items-center justify-center text-[11px] font-semibold text-[#717171] select-none"
            >
              {day}
            </div>
          ))}
        </div>

        <div
          className="grid grid-cols-7 gap-y-0.5"
          onMouseLeave={() => onHoverDate(null)}
        >
          {cells.map((date, cellIdx) => {
            if (!date) {
              return (
                <div
                  key={`empty-${cellIdx}`}
                  className="h-9 min-[390px]:h-10 sm:h-9 md:h-10"
                />
              );
            }

            const disabled = isDateDisabled(date);
            const isStart = isSameDay(date, rangeStart);
            const isEnd = Boolean(
              normalizedCheckOut && isSameDay(date, normalizedCheckOut)
            );
            const isHoveredEnd = Boolean(
              isPreviewing && isSameDay(date, normalizedHovered)
            );
            const isInBetween = Boolean(
              hasSpan && date > rangeStart && date < rangeEnd
            );
            const isSelectedEndpoint = isStart || isEnd;

            const showLeftHalfBand = Boolean(hasSpan && (isEnd || isHoveredEnd));
            const showRightHalfBand = Boolean(hasSpan && isStart);

            const ariaLabel = date.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            });

            return (
              <div
                key={date.getTime()}
                className="relative h-9 min-[390px]:h-10 sm:h-9 md:h-10 flex items-center justify-center"
              >
                {isInBetween && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 inset-x-0 bg-[#ffe4e6]/85"
                  />
                )}
                {showLeftHalfBand && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 right-1/2 bg-[#ffe4e6]/85"
                  />
                )}
                {showRightHalfBand && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-1/2 right-0 bg-[#ffe4e6]/85"
                  />
                )}

                <button
                  type="button"
                  disabled={disabled}
                  aria-label={ariaLabel}
                  aria-disabled={disabled}
                  aria-pressed={isSelectedEndpoint}
                  onClick={() => {
                    if (!disabled) onSelectDate(date);
                  }}
                  onMouseEnter={() => {
                    if (!disabled) onHoverDate(date);
                  }}
                  className={[
                    "relative z-10 w-9 h-9 min-[390px]:w-10 min-[390px]:h-10 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-[13px] md:text-[14px] transition-colors select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#222222] focus-visible:ring-offset-1",
                    disabled
                      ? "text-[#b0b0b0] line-through decoration-[#b0b0b0]/80 cursor-not-allowed"
                      : isSelectedEndpoint
                      ? "bg-[#e11d48] text-white font-semibold cursor-pointer shadow-sm"
                      : isHoveredEnd
                      ? "bg-[#e11d48]/90 text-white font-semibold cursor-pointer"
                      : "text-[#222222] font-medium cursor-pointer hover:ring-1 hover:ring-[#222222] hover:ring-inset",
                  ].join(" ")}
                >
                  {date.getDate()}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-[0_24px_64px_rgba(0,0,0,0.2)] p-4 sm:p-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-6 mb-5">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-[#222222] leading-snug">
            {headerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#717171] mt-0.5 truncate">
            {headerSubtitle}
          </p>
        </div>

        {/* Check-in / Check-out pills inside modal header for effortless switching */}
        {onSwitchField && (
          <div className="grid grid-cols-2 rounded-xl border border-gray-300 bg-white overflow-hidden shrink-0 sm:w-[270px]">
            <button
              type="button"
              onClick={() => onSwitchField("checkIn")}
              className={`text-left px-3 py-2 border-r border-gray-300 transition-colors cursor-pointer focus:outline-none ${
                activeField === "checkIn"
                  ? "ring-2 ring-inset ring-[#222222] rounded-l-xl bg-white relative z-10"
                  : "hover:bg-gray-50"
              }`}
            >
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#222222] leading-tight">
                CHECK-IN
              </span>
              <span
                className={`block mt-0.5 text-xs truncate ${
                  checkIn ? "font-medium text-[#222222]" : "text-[#717171]"
                }`}
              >
                {formatCompactDate(checkIn)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchField("checkOut")}
              className={`text-left px-3 py-2 transition-colors cursor-pointer focus:outline-none ${
                activeField === "checkOut"
                  ? "ring-2 ring-inset ring-[#222222] rounded-r-xl bg-white relative z-10"
                  : "hover:bg-gray-50"
              }`}
            >
              <span className="block text-[9px] font-bold uppercase tracking-wider text-[#222222] leading-tight">
                CHECK-OUT
              </span>
              <span
                className={`block mt-0.5 text-xs truncate ${
                  checkOut ? "font-medium text-[#222222]" : "text-[#717171]"
                }`}
              >
                {formatCompactDate(checkOut)}
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={onPrevMonth}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className={`absolute left-0 top-0.5 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            canGoPrev
              ? "text-[#222222] hover:bg-gray-100 cursor-pointer"
              : "text-gray-300 cursor-not-allowed"
          }`}
        >
          <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
        </button>

        <button
          type="button"
          onClick={onNextMonth}
          aria-label="Next month"
          className="absolute right-0 top-0.5 z-20 w-8 h-8 rounded-full flex items-center justify-center text-[#222222] hover:bg-gray-100 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-6 md:gap-8">
          {renderMonth(viewMonth, 0)}
          {renderMonth(secondMonth, 1)}
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClearDates}
          disabled={!checkIn && !checkOut}
          className="text-sm font-semibold text-[#222222] underline underline-offset-2 hover:bg-gray-100 px-2.5 py-1.5 -ml-2.5 rounded-lg transition-colors cursor-pointer disabled:text-gray-300 disabled:no-underline disabled:hover:bg-transparent disabled:cursor-not-allowed"
        >
          Clear dates
        </button>

        <button
          type="button"
          onClick={onClose}
          className="bg-[#222222] hover:bg-black text-white text-sm font-semibold px-5 py-2 rounded-full transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default DualMonthCalendar;
