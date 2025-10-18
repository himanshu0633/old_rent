const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const Booking = require("../models/booking");
const Listing = require("../models/listing");

// ✅ Middleware: Check if user is logged in
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "Login required.");
        return res.redirect("/login");
    }
    next();
};

// ✅ Ensure uploads directory exists
const uploadFolder = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadFolder)) {
    fs.mkdirSync(uploadFolder, { recursive: true });
}

// ✅ Multer storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadFolder),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1E9) + ext;
        cb(null, uniqueName);
    }
});

const upload = multer({ storage });

// ✅ POST /bookings/:listingId/book — Create a booking
router.post("/:listingId/book", isLoggedIn, upload.single("aadhaar"), async (req, res) => {
    const { listingId } = req.params;
    const { phone } = req.body;

    try {
        const listing = await Listing.findById(listingId);
        if (!listing) {
            req.flash("error", "Listing not found.");
            return res.redirect("/home");
        }

        // ✅ Create booking record
        const booking = new Booking({
            listing: listingId,
            user: req.session.user._id,
            phone,
            aadhaarImage: {
                filename: req.file?.filename || '',
                url: req.file ? `/uploads/${req.file.filename}` : ''
            }
        });

        await booking.save();

        console.log("✅ Booking created:", booking);

        req.flash("success", "🎉 Booking confirmed!");
        res.redirect(`/home/${listingId}`);
    } catch (err) {
        console.error("❌ Booking error:", err);
        req.flash("error", "Failed to create booking.");
        res.redirect("/home");
    }
});

module.exports = router;
