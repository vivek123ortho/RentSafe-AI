import asyncHandler from "express-async-handler";
import Property from "../models/Property.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import AIHistory from "../models/AIHistory.js";

// @desc    Analytics across the logged-in owner's own properties
// @route   GET /api/analytics/owner
// @access  Private (owner/admin)
export const getOwnerAnalytics = asyncHandler(async (req, res) => {
  const properties = await Property.find({ owner: req.user._id });
  const propertyIds = properties.map((p) => p._id);

  const [bookings, reviews] = await Promise.all([
    Booking.find({ property: { $in: propertyIds } }),
    Review.find({ property: { $in: propertyIds }, isHidden: false }),
  ]);

  const totalViews = properties.reduce((sum, p) => sum + (p.views || 0), 0);

  const bookingsByStatus = ["pending", "confirmed", "cancelled", "completed"].reduce((acc, status) => {
    acc[status] = bookings.filter((b) => b.status === status).length;
    return acc;
  }, {});

  const averageRating = reviews.length > 0
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
    : 0;

  // Per-property breakdown, sorted by views (most-viewed first) — useful for
  // an owner to see which listings are performing best
  const perProperty = properties
    .map((p) => ({
      propertyId: p._id,
      title: p.title,
      views: p.views || 0,
      bookingCount: bookings.filter((b) => b.property.toString() === p._id.toString()).length,
      reviewCount: reviews.filter((r) => r.property.toString() === p._id.toString()).length,
    }))
    .sort((a, b) => b.views - a.views);

  res.json({
    success: true,
    summary: {
      totalProperties: properties.length,
      totalViews,
      totalBookings: bookings.length,
      totalReviews: reviews.length,
      averageRating,
      bookingsByStatus,
    },
    perProperty,
  });
});

// @desc    Site-wide analytics for the admin panel
// @route   GET /api/analytics/admin
// @access  Private (admin)
export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalStudents,
    totalOwners,
    totalProperties,
    activeProperties,
    totalBookings,
    totalReviews,
    highRiskScamChecks,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "student" }),
    User.countDocuments({ role: "owner" }),
    Property.countDocuments(),
    Property.countDocuments({ isActive: true }),
    Booking.countDocuments(),
    Review.countDocuments({ isHidden: false }),
    AIHistory.countDocuments({ feature: "scam_detection", "output.riskLevel": "High" }),
  ]);

  // Monthly listings trend — last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const monthlyListingsRaw = await Property.aggregate([
    { $match: { createdAt: { $gte: sixMonthsAgo } } },
    {
      $group: {
        _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyListings = monthlyListingsRaw.map((m) => ({
    label: `${monthNames[m._id.month - 1]} ${m._id.year}`,
    count: m.count,
  }));

  // Popular cities by active listing count (top 6)
  const popularCitiesRaw = await Property.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: "$city", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 6 },
  ]);
  const popularCities = popularCitiesRaw.map((c) => ({ city: c._id, count: c.count }));

  // Average rent by city (top 6 by listing count, same set as above for consistency)
  const avgRentByCityRaw = await Property.aggregate([
    { $match: { isActive: true, city: { $in: popularCities.map((c) => c.city) } } },
    { $group: { _id: "$city", avgRent: { $avg: "$price" } } },
  ]);
  const avgRentByCity = avgRentByCityRaw.map((c) => ({ city: c._id, avgRent: Math.round(c.avgRent) }));

  res.json({
    success: true,
    summary: {
      totalUsers,
      totalStudents,
      totalOwners,
      totalProperties,
      activeProperties,
      totalBookings,
      totalReviews,
      highRiskScamChecks,
    },
    monthlyListings,
    popularCities,
    avgRentByCity,
  });
});
