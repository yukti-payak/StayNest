import Listing from "../models/Listing.js";
import mbxGeocoding from "@mapbox/mapbox-sdk/services/geocoding.js";
import redis from "../config/redis.js";

const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });


export const getAllListings = async (req, res) => {
  try {
    const { category, title, query, search } = req.query;

    
    const searchTerm = (query || search || title || "").trim();


    const categoryKey = category || "all";
    const searchQueryKey = searchTerm ? searchTerm.toLowerCase().replace(/\s+/g, "-") : "all";
    const cacheKey = `listings:cat:${categoryKey}:search:${searchQueryKey}`;

  
    const cachedListings = await redis.get(cacheKey);

    if (cachedListings) {
      console.log(`⚡ Cache Hit: ${cacheKey}`);
      return res.status(200).json(JSON.parse(cachedListings));
    }

    console.log(`🐢 Cache Miss: Fetching from MongoDB (${cacheKey})`);

    
    let filter = {};


    if (category && category !== "All") {
      filter.category = category;
    }

    
    if (searchTerm !== "") {
      const regex = new RegExp(searchTerm, "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { location: regex },
        { country: regex },
      ];
    }
    console.log("filter",filter)

    const listings = await Listing.find(filter)
      .populate("owner", "name email")
      .sort({ createdAt: -1 });

    const responseData = {
      success: true,
      count: listings.length,
      data: listings,
    };

    await redis.set(cacheKey, JSON.stringify(responseData), "EX", 3600);

    return res.status(200).json(responseData);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const getListingById = async (req, res) => {
  try {
    const { id } = req.params;
    console.log("Requested Listing ID:", id);

    const listing = await Listing.findById(id)
      .populate("owner", "name email")
      .populate({
        path: "reviews",
        populate: {
          path: "author",
          select: "name",
        },
      });

    console.log("Found Listing:", listing);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: listing,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const createListing = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Please log in to create a listing",
      });
    }

    const bodyData = req.body.listing || req.body;
    const { title, description, price, location, country, category } = bodyData;

 
    const geoResponse = await geocodingClient
      .forwardGeocode({
        query: `${location}, ${country}`,
        limit: 1,
      })
      .send();

    const geometry = geoResponse.body.features[0]?.geometry || {
      type: "Point",
      coordinates: [0, 0],
    };

    const listing = new Listing({
      title,
      description,
      price,
      location,
      country,
      category,
      geometry,
      owner: req.user._id,
    });

    if (req.file) {
      listing.image = {
        url: req.file.path,
        filename: req.file.filename,
      };
    }

    await listing.save();

    const keys = await redis.keys("listings:*");
    if (keys.length > 0) {
      await redis.del(keys);
      console.log(`🧹 Cache Invalidated: Cleared ${keys.length} key(s)`);
    }

    return res.status(201).json({
      success: true,
      message: "Listing created successfully",
      data: listing,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateListing = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }

    const bodyData = req.body.listing || req.body;
    const { title, description, price, location, country, category } = bodyData;

    
    if (
      (location && location !== listing.location) ||
      (country && country !== listing.country)
    ) {
      const geoResponse = await geocodingClient
        .forwardGeocode({
          query: `${location || listing.location}, ${country || listing.country}`,
          limit: 1,
        })
        .send();

      if (geoResponse.body.features[0]?.geometry) {
        listing.geometry = geoResponse.body.features[0].geometry;
      }
    }

    listing.title = title || listing.title;
    listing.description = description || listing.description;
    listing.price = price || listing.price;
    listing.location = location || listing.location;
    listing.country = country || listing.country;
    listing.category = category || listing.category;

    if (req.file) {
      listing.image = {
        url: req.file.path,
        filename: req.file.filename,
      };
    }

    await listing.save();

    return res.status(200).json({
      success: true,
      message: "Listing updated successfully",
      data: listing,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        message: "Listing not found",
      });
    }

    await listing.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Listing deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};