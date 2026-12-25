import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from 'cors';
import cookieParser from 'cookie-parser';
import connectDB from "./config/db.js";
import listingRoutes from "./routes/listingRoutes.js";
import authRoutes from './routes/authRoutes.js';
import reviewRoutes from "./routes/reviewRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import coHostRoutes from "./routes/coHostRoutes.js";

const PORT = 8080;
const app = express();

connectDB();

app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://stay-nest-web.vercel.app"
  ],
  credentials: true
}));


app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/listings/:id/reviews", reviewRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/cohost", coHostRoutes);

app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});