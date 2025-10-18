const express = require("express");
const router = express.Router();
const Listing = require('../models/listing');


// ✅ Middleware to check if user is logged in
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "Please login first!");
        return res.redirect("/login");
    }
    next();
};
// GET /about
router.get("/about", (req, res) => {
    res.render("about", {
        currentUser: req.session.user || null
    });
});

module.exports = router;
