import Review from "../models/Review.js";
import Listing from "../models/Listing.js";

export const createReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { comment, rating } = req.body;

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    const newReview = new Review({
      comment,
      rating,
      author: req.user._id,
    });

    await newReview.save();

    await Listing.findByIdAndUpdate(id, {
      $push: { reviews: newReview._id },
    });

    await newReview.populate("author", "name username email");

    res.status(201).json({
      message: "Review added successfully",
      review: newReview,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to add review" });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const { id, reviewId } = req.params;

    await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });

    await Review.findByIdAndDelete(reviewId);

    res.status(200).json({ message: "Review deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message || "Failed to delete review" });
  }
};