import express from "express";
import multer from "multer";
import { storage } from "../config/cloudConfig.js";
import { protect } from "../middleware/authMiddleware.js";

import {
  getAllListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
} from "../controllers/listingController.js";

const router = express.Router();

const upload = multer({ storage });

router.get("/", getAllListings);
router.get("/:id", getListingById);

router.post("/", protect, upload.single("image"), createListing);
router.put("/:id", protect, upload.single("listing[image]"), updateListing);
router.delete("/:id", protect, deleteListing);

export default router;