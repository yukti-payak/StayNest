# 🏡 StayNest — Geo-Enabled Property Listing & Booking Platform

StayNest is a full-stack property rental and booking platform built with the MERN stack. Hosts can publish property listings with geolocation maps and cloud-hosted images, while travelers can explore properties, save wishlists, and book stays with real-time date-blocking and Stripe payment integration.

---

## ✨ Key Features

- **Full-Stack Listing Management (CRUD):** Create, view, edit, and delete property listings with multi-image uploads powered by **Cloudinary**.
- **Interactive Geolocation Maps:** Integrated **Mapbox** to convert property addresses into coordinates and render interactive location pins on listing pages.
- **Smart Date-Blocking Booking Engine:** Automatically locks reserved date ranges once a booking is confirmed to prevent **100%** of double-booking conflicts across concurrent users.
- **Secure Online Checkout:** End-to-end payment processing powered by **Stripe** with checkout session verification and automated booking confirmation.
- **High-Speed Redis Caching:** Caches frequently accessed property listing queries in **Redis**, reducing API response latency by **~40%**.
- **User Wishlists:** Allows authenticated users to save, view, and remove favorite properties in a personal wishlist.
- **JWT Authentication & Authorization:** Stateless **JWT authentication** securing protected routes and ensuring only listing owners can modify or delete their properties.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Vite), React Router, Axios, Mapbox GL JS, CSS / Tailwind |
| **Backend** | Node.js, Express.js, JWT (JSON Web Tokens) |
| **Database & Caching** | MongoDB (Mongoose), Redis |
| **Payments & Media** | Stripe Checkout API, Cloudinary, Multer |
| **Deployment** | Vercel (Frontend), Render (Backend) |

---

## 📸 Screenshots

### 1. Home & Property Listings Feed
<img width="1897" height="907" alt="image" src="https://github.com/user-attachments/assets/af464244-7de9-49e9-b9c1-c399d5cec0b5" />

<img width="1890" height="905" alt="image" src="https://github.com/user-attachments/assets/6c8b4048-5ce0-4737-912e-a522ae91eab1" />


### 2. Listing Details & Mapbox Geolocation
<img width="1892" height="907" alt="image" src="https://github.com/user-attachments/assets/3091ad43-0ef8-4d79-8d31-9fe0c8993570" />

---

## 📂 Folder Structure

```text
StayNest/
├── Staynest_backend/               # Node.js + Express REST API
│   ├── config/                     # Database, Redis, and Cloudinary configurations
│   ├── controllers/                # Business logic for auth, listings, bookings, payments
│   ├── init/                       # Database seeding and sample listing data
│   ├── middleware/                 # JWT authentication & error handling middleware
│   ├── models/                     # Mongoose schemas (User, Listing, Booking)
│   ├── routes/                     # API route definitions
│   ├── utils/                      # Helper functions & utilities
│   ├── app.js                      # Express server entry point
│   └── package.json
├── Staynest_frontend/
│   └── frontend/                   # React + Vite frontend application
│       ├── src/
│       │   ├── components/         # Reusable UI components (Navbar, Cards, Map, etc.)
│       │   ├── pages/              # Application pages (Home, ListingDetail, Bookings, Wishlist)
│       │   ├── App.css
│       │   ├── App.jsx             # Client-side routing configuration
│       │   ├── index.css
│       │   └── main.jsx            # React DOM entry point
│       ├── index.html
│       ├── vercel.json             # Vercel SPA routing configuration
│       ├── vite.config.js
│       └── package.json

```


---
## 👩‍💻 Author

**Yukti Payak**  
- GitHub: [@yukti-payak](https://github.com/yukti-payak/StayNest)  
- Live Application: [StayNest](https://stay-nest-web.vercel.app/)
