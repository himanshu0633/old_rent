const express = require("express");
const router = express.Router();
const Listing = require("../models/listing");
const User = require("../models/user");
const Booking = require("../models/booking");
const Contact = require("../models/contact");

// ✅ Middleware to check login
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "Please login first!");
        return res.redirect("/login");
    }
    next();
};

// ✅ Middleware to check admin
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.username === "himanshu@1234") {
        return next();
    }
    req.flash("error", "Unauthorized");
    return res.redirect("/home");
};

// ✅ Admin Dashboard Route



router.get("/admin/dashboard", async (req, res) => {
    const { query, statusFilter, page = 1 } = req.query;
    const limit = 10;
    const skip = (page - 1) * limit;

    // 1. Search filter
    const userQuery = {};
    if (query) {
        userQuery.$or = [
            { name: new RegExp(query, "i") },
            { phone: new RegExp(query, "i") }
        ];
    }

    const allUsers = await User.find(userQuery).skip(skip).limit(limit).lean();
    const totalUsersCount = await User.countDocuments(userQuery);
    const totalPages = Math.ceil(totalUsersCount / limit);

    const userIds = allUsers.map(user => user._id);

    // 2. Fetch all bookings and contacts related to these users
    const bookings = await Booking.find({ user: { $in: userIds } }).lean();
    const contacts = await Contact.find({}).lean(); // Contact doesn't store user ref

    // 3. Map bookings and contacts to user
    const bookingsMap = {};
    const contactsMap = {};
    const whatsappMap = {};

    bookings.forEach(b => {
        if (!bookingsMap[b.user]) bookingsMap[b.user] = [];
        bookingsMap[b.user].push(b);
    });

    contacts.forEach(c => {
        // Match by phone
        contactsMap[c.contactNumber] = true;
        whatsappMap[c.contactNumber] = c.whatsappNumber;
    });

    // 4. Add booking/contact info to each user
    const usersWithStatus = allUsers.map(user => {
        const phone = user.phone;
        return {
            ...user,
            whatsapp: whatsappMap[phone] || "", // ✅ Add WhatsApp number
            bookingStatus: bookingsMap[user._id]?.length > 0,
            contactStatus: contactsMap[phone] || false
        };
    });

    // 5. For top cities and locations
    const topCities = await Listing.aggregate([
        { $group: { _id: "$city", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
    ]);
    const topLocations = await Listing.aggregate([
        { $group: { _id: "$location", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 }
    ]);

    const totalListings = await Listing.countDocuments();
    const totalUsers = await User.countDocuments();

    res.render("admin/dashboard", {
        users: usersWithStatus,
        totalUsersCount,
        currentPage: parseInt(page),
        totalPages,
        searchQuery: query || "",
        statusFilter: statusFilter || "",
        topCities,
        topLocations,
        totalListings,
        totalUsers
    });
});

module.exports = router;
