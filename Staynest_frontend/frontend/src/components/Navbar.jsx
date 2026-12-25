import React, { useState, useEffect, useRef } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Search,
  X,
  Menu,
  User,
  LogOut,
  Heart,
  Calendar,
  Plus,
} from "lucide-react";
import API from "../api/axios";

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user"));
  } catch {
    return null;
  }
};

/* Top-bar links (visible from md and up) */
const topLink = ({ isActive }) =>
  `flex items-center gap-2 px-3 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
    isActive
      ? "bg-gray-100 text-gray-900"
      : "text-gray-800 hover:bg-gray-100"
  }`;

/* Dropdown menu rows */
const menuRow =
  "flex items-center gap-3 w-full px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors text-left";

const Navbar = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef(null);

  const [searchTerm, setSearchTerm] = useState(searchParams.get("query") || "");

  const user = getStoredUser();
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  // Keep input in sync with the URL
  useEffect(() => {
    setSearchTerm(searchParams.get("query") || "");
  }, [searchParams]);

  // Close the menu whenever the route changes
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  // Subtle shadow once the page scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close on outside click / Escape
  useEffect(() => {
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsMenuOpen(false);
      }
    };
    const onKey = (e) => e.key === "Escape" && setIsMenuOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await API.post("/auth/logout");
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setIsMenuOpen(false);
      navigate("/");
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const queryParams = new URLSearchParams(searchParams);
    if (searchTerm.trim()) {
      queryParams.set("query", searchTerm.trim());
    } else {
      queryParams.delete("query");
    }
    navigate(`/?${queryParams.toString()}`);
  };

  return (
    <header
      className={`sticky top-0 z-50 bg-white border-b transition-shadow duration-200 ${
        scrolled ? "border-gray-200 shadow-sm" : "border-gray-200/70"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-2 md:py-0 md:h-20 flex flex-wrap md:flex-nowrap items-center justify-between gap-x-4 gap-y-2">
        {/* ───────── Logo ───────── */}
        <Link
          to="/"
          aria-label="StayNest home"
          className="flex items-center shrink-0"
        >
          <img
            src="/logo.png"
            alt="StayNest"
            className="h-12 md:h-16 w-auto max-w-[180px] sm:max-w-[240px] object-contain object-left"
          />
        </Link>

        {/* ───────── Search ─────────
            Mobile: drops to its own full-width row.
            md+: sits in the middle of the bar. */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="order-last md:order-none w-full md:w-auto md:flex-1 md:max-w-[480px] md:mx-auto min-w-0"
        >
          <div className="flex items-center w-full h-12 bg-white border border-gray-300 rounded-full shadow-sm hover:shadow-md transition-shadow focus-within:border-gray-400 focus-within:shadow-md">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search destinations, title, location…"
              aria-label="Search listings"
              className="flex-1 min-w-0 h-full pl-5 pr-2 text-sm text-gray-800 placeholder-gray-500 bg-transparent outline-none truncate"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="shrink-0 p-1.5 mr-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <button
              type="submit"
              aria-label="Search"
              className="shrink-0 flex items-center justify-center w-9 h-9 mr-1.5 rounded-full bg-rose-500 hover:bg-rose-600 active:bg-rose-700 text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 focus-visible:ring-offset-2"
            >
              <Search className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        </form>

        {/* ───────── Right side ───────── */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Quick links: icon-only on md, with labels from lg */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
            <NavLink
              to="/listings/new"
              className={topLink}
              aria-label="Add listing"
              title="Add listing"
            >
              <Plus className="w-[18px] h-[18px]" />
              <span className="hidden lg:inline">Add listing</span>
            </NavLink>

            <NavLink
              to="/wishlist"
              className={topLink}
              aria-label="Wishlist"
              title="Wishlist"
            >
              <Heart className="w-[18px] h-[18px]" />
              <span className="hidden lg:inline">Wishlist</span>
            </NavLink>
          </nav>

          {/* Menu pill (hamburger + avatar) */}
          <div className="relative ml-1" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label="Open menu"
              className="flex items-center gap-3 h-11 pl-3.5 pr-1.5 rounded-full border border-gray-300 bg-white hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              <Menu className="w-4 h-4 text-gray-700" />
              {user ? (
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-rose-500 text-white text-sm font-semibold">
                  {initial}
                </span>
              ) : (
                <span className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 text-gray-500 overflow-hidden">
                  <User className="w-5 h-5 fill-gray-400 text-gray-400" />
                </span>
              )}
            </button>

            {isMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] bg-white border border-gray-200 rounded-2xl shadow-xl py-2 origin-top-right"
              >
                {user ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-gray-100 mb-1">
                      <p className="text-xs text-gray-500">Signed in as</p>
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {user.name}
                      </p>
                    </div>

                    <Link to="/my-bookings" role="menuitem" className={menuRow}>
                      <Calendar className="w-4 h-4 text-gray-500" />
                      My bookings
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/signup"
                      role="menuitem"
                      className={`${menuRow} font-semibold text-gray-900`}
                    >
                      Sign up
                    </Link>
                    <Link to="/login" role="menuitem" className={menuRow}>
                      Log in
                    </Link>
                  </>
                )}

                {/* These two already live in the top bar from md up,
                    so they only appear in the dropdown on mobile. */}
                <div className="md:hidden border-t border-gray-100 mt-1 pt-1">
                  <Link to="/listings/new" role="menuitem" className={menuRow}>
                    <Plus className="w-4 h-4 text-gray-500" />
                    Add listing
                  </Link>
                  <Link to="/wishlist" role="menuitem" className={menuRow}>
                    <Heart className="w-4 h-4 text-gray-500" />
                    Wishlist
                  </Link>
                </div>

                {user && (
                  <div className="border-t border-gray-100 mt-1 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className={`${menuRow} text-rose-600 hover:bg-rose-50`}
                    >
                      <LogOut className="w-4 h-4" />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;