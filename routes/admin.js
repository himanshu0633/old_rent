const express = require("express");
const router = express.Router();
const Contact = require("../models/contact");
const User = require("../models/user");


const Booking = require("../models/booking");
const Listing = require("../models/listing");



// ✅ Middleware to check if user is logged in
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "Please login first!");
        return res.redirect("/login");
    }
    next();
};

// ✅ Middleware to check if current user is admin
const isAdmin = (req, res, next) => {
    if (req.session.user && req.session.user.username === "himanshu@1234") {
        return next();
    }
    req.flash("error", "Access denied.");
    res.redirect("/login");
};

///////////////////////////// USER ROUTES ///////////////////////////

// ✅ GET Contact Form for normal user
router.get("/", isLoggedIn, (req, res) => {
    res.render("contact", {
        success: req.flash("success"),
        error: req.flash("error")
    });
});

// ✅ POST Submit Contact Form
router.post("/", isLoggedIn, async (req, res) => {
    try {
        const { whatsappNumber, message } = req.body;
        const user = await User.findById(req.session.user._id);

        const newMessage = new Contact({
            name: user.username,
            email: user.email,
            contactNumber: user.phone,
            whatsappNumber,
            message
        });

        await newMessage.save();
        req.flash("success", "Your message has been submitted successfully!");
        res.redirect("/contact");
    } catch (err) {
        console.error("Contact form error:", err);
        req.flash("error", "Something went wrong.");
        res.redirect("/contact");
    }
});

/////////////////////////// ADMIN ROUTES ///////////////////////////

// ✅ GET Admin View All Contact Messages
router.get("/admin/contacts", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const allMessages = await Contact.find().sort({ createdAt: -1 });
        res.render("admin/contactMessages", { allMessages });
    } catch (err) {
        console.error("Error fetching messages:", err);
        req.flash("error", "Failed to load contact messages.");
        res.redirect("/home");
    }
});

// ✅ POST Admin Delete Contact Message
router.post("/admin/contacts/:id/delete", isLoggedIn, isAdmin, async (req, res) => {
    try {
        await Contact.findByIdAndDelete(req.params.id);
        req.flash("success", "Message deleted successfully!");
        res.redirect("/contact/admin/contacts");  // ✅ CORRECT ROUTE
    } catch (err) {
        console.error("Error deleting message:", err);
        req.flash("error", "Failed to delete message.");
        res.redirect("/contact/admin/contacts");  // ✅ CORRECT ROUTE
    }
});
router.get("/listings", async (req, res) => {
    try {
        const listings = await Listing.find().populate("comments.user");
        res.render("listings/index", { listings });  // ya JSON response
    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

router.get("/admin/bookings", isLoggedIn, isAdmin, async (req, res) => {
    try {
        // Fetch all bookings and populate related fields
        const bookings = await Booking.find({})
            .populate("user", "name email username phone") // Populate user details
            .populate("listing", "title city location") // Populate listing details
            .sort({ createdAt: -1 }); // Sort by most recent

        res.render("admin/bookings", { bookings });
    } catch (err) {
        console.error("❌ Error fetching bookings:", err);
        req.flash("error", "Failed to load bookings.");
        res.redirect("/home");
    }
});
router.delete("/admin/bookings/:id", isLoggedIn, isAdmin, async (req, res) => {
    try {
        await Booking.findByIdAndDelete(req.params.id);
        req.flash("success", "Booking deleted successfully.");
        res.redirect("/admin/bookings");
    } catch (err) {
        console.error("❌ Error deleting booking:", err);
        req.flash("error", "Failed to delete booking.");
        res.redirect("/admin/bookings");
    }
});



module.exports = router;
