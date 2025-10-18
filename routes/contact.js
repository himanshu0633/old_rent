const express = require("express");
const router = express.Router();
const Contact = require("../models/contact");
const User = require("../models/user");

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
    res.redirect("/");
};

// ✅ GET Contact Form
// ✅ Update this
router.get("/", isLoggedIn, async (req, res) => {
    try {
        if (req.session.user.username === "himanshu@1234") {
            const allMessages = await Contact.find().sort({ createdAt: -1 });
            return res.render("admin/contacts", { allMessages });
        }

        res.render("contact", {
            success: req.flash("success"),
            error: req.flash("error")
        });
    } catch (err) {
        console.error("Error loading contact page:", err);
        req.flash("error", "Something went wrong.");
        res.redirect("/");
    }
});


// ✅ POST Submit Contact Form
router.post("/", isLoggedIn, async (req, res) => {

    try {
        const { whatsappNumber, message } = req.body;

        const user = await User.findById(req.session.user._id);

        const newMessage = new Contact({
            name: user.username,
            email: user.email,
            contactNumber: user.phone,  // Ensure 'phone' exists in your User model
            whatsappNumber,
            message
        });

        await newMessage.save();
        req.flash("success", "Your message has been submitted successfully!");
        res.redirect("/home");
    } catch (err) {
        console.error("Contact form error:", err);
        req.flash("error", "Something went wrong.");
        res.redirect("/contact");
    }
});

// ✅ GET Admin View All Contact Messages
router.get("/admin/contacts", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const allMessages = await Contact.find().sort({ createdAt: -1 });
        res.render("admin/contacts", { allMessages }); // Make sure this EJS exists
    } catch (err) {
        console.error("Error fetching messages:", err);
        req.flash("error", "Failed to load contact messages.");
        res.redirect("/");
    }
});

// ✅ POST Admin Delete Contact Message
router.post("/admin/contacts/:id/delete", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await Contact.findByIdAndDelete(id);
        req.flash("success", "Message deleted successfully!");
        res.redirect("/contact/admin/contacts");
    } catch (err) {
        console.error("Error deleting message:", err);  // ✅ Check console here
        req.flash("error", "Failed to delete message.");
        res.redirect("/contact/admin/contacts");
    }
});


module.exports = router;


