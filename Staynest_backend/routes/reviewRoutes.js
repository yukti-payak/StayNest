import express from "express";
import { createReview, deleteReview } from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { isReviewAuthor } from "../middleware/isReviewAuthor.js";

const router = express.Router({ mergeParams: true });

router.post("/", protect, createReview);

router.delete("/:reviewId", protect, isReviewAuthor, deleteReview);

export default router;