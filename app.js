const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
const flash = require("connect-flash");
const Listing = require("./models/listing");
const User = require("./models/user");
const authRoutes = require("./routes/auth");
const bookingRoutes = require("./routes/bookings");
const adminRoutes = require("./routes/admin");
const mongo_url = "mongodb://127.0.0.1:27017/wanderlust";
const contactRoutes = require("./routes/contact");
const Booking = require("./models/booking");  // or adjust path
const Contact = require("./models/contact");
const dashboardRoutes = require('./routes/dashboard'); // ✅ path may vary
const staticRoutes = require('./routes/static');


const methodOverride = require('method-override');
const commentRoutes = require('./routes/comments');

// const adminRoutes = require("./routes/admin");

// Middleware setup
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
    secret: "supersecretkey",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));
app.use(flash());
app.use(express.static(path.join(__dirname, 'public')));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Custom middleware
app.use((req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    next();
});
app.use(methodOverride('_method'));
app.use("/", authRoutes);
app.use("/contact", contactRoutes);  // ✅ Handles /contact, /contact/admin/contacts
app.use("/", adminRoutes);
app.use("/admin", adminRoutes);

app.use(dashboardRoutes); // ✅ This enables all routes from dashboard.js
app.use('/', staticRoutes);
app.use(bookingRoutes);
app.use("/bookings", bookingRoutes);
app.use('/comments', commentRoutes);
app.use(commentRoutes);


app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Auth middleware
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "Please login first!");
        return res.redirect("/login");
    }
    next();
};

const isAdmin = (req, res, next) => {
    if (!req.session.user || req.session.user.username !== "himanshu@1234") {
        req.flash("error", "Only admin can perform this action!");
        return res.redirect("/home");
    }
    next();
};

// Routes
app.use("/", authRoutes);

app.get("/", (req, res) => res.redirect("/login"));

// Listings
app.post("/home", isLoggedIn, isAdmin, async (req, res) => {
    try {
        const newListing = new Listing({
            title: req.body.title,
            description: req.body.description,
            price: req.body.price,
            location: req.body.location,
            state: req.body.state,
            city: req.body.city,
            country: req.body.country,
            image: {
                url: req.body.imageUrl,
                filename: "manual-upload"
            },
            comments: [],
            roomType:req.body.roomType
        });
        await newListing.save();
        req.flash("success", "Listing created successfully!");
        res.redirect("/home");
    } catch (err) {
        console.error("Create listing error:", err);
        req.flash("error", "Error creating listing");
        res.redirect("/home");
    }
});

app.get("/home", isLoggedIn, async (req, res) => {
    try {
        const { city, location, search , roomType} = req.query;
        const filter = {};

        if (city) filter.city = { $regex: new RegExp(`^${city}$`, "i") };
        if (location) filter.location = { $regex: new RegExp(`^${location}$`, "i") };
            if (roomType) filter.roomType = roomType; 
        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } }
            ];
        }

        const allListings = await Listing.find(filter);
        const uniqueCities = await Listing.distinct("city");

        res.render("listings/index", {
            allListings,
            uniqueCities: [...new Set(uniqueCities.map(c => c?.trim()?.toLowerCase()).filter(Boolean))],
            query: req.query
        });
    } catch (err) {
        console.error("Home error:", err);
        req.flash("error", "Error fetching listings");
        res.redirect("/");
    }
});

app.get("/home/new", isLoggedIn, isAdmin, (req, res) => {
    res.render("listings/new");
});



app.post("/home/:id/delete", isLoggedIn, isAdmin, async (req, res) => {
    try {
        await Listing.findByIdAndDelete(req.params.id);
        req.flash("success", "Listing deleted successfully!");
        res.redirect("/home");
    } catch (err) {
        console.error("Delete listing error:", err);
        req.flash("error", "Error deleting listing");
        res.redirect("/home");
    }
});

app.get("/home/:id/edit", isLoggedIn, isAdmin, async (req, res) => {
    try {
const listing = await Listing.findById(req.params.id)
    .populate({
        path: 'comments',
        populate: { path: 'user', select: 'name phone' }
    });
        if (!listing) {
            req.flash("error", "Listing not found");
            return res.redirect("/home");
        }
        res.render("listings/edit", { listing });
    } catch (err) {
        console.error("Edit listing error:", err);
        req.flash("error", "Error fetching listing");
        res.redirect("/home");
    }
});

app.post("/home/:id/edit", isLoggedIn, isAdmin, async (req, res) => {
    try {
        await Listing.findByIdAndUpdate(req.params.id, {
            title: req.body.title,
            description: req.body.description,
            price: req.body.price,
            location: req.body.location,
            state: req.body.state,
            city: req.body.city,
            country: req.body.country,
            image: {
                url: req.body.imageUrl,
                filename: "manual-upload"
            }
        });
        req.flash("success", "Listing updated successfully!");
        res.redirect("/home");
    } catch (err) {
        console.error("Update listing error:", err);
        req.flash("error", "Error updating listing");
        res.redirect("/home");
    }
});
// Wishlist
app.post("/wishlist/:listingId/toggle", isLoggedIn, async (req, res) => {
    try {
        const { listingId } = req.params;
        const user = await User.findById(req.session.user._id);

        if (!user) {
            return res.status(404).json({ success: false, error: "User not found" });
        }

        const listingIndex = user.wishlist.indexOf(listingId);
        if (listingIndex === -1) {
            user.wishlist.push(listingId);
        } else {
            user.wishlist.splice(listingIndex, 1);
        }

        await user.save();

        res.json({
            success: true,
            isSaved: listingIndex === -1,
            wishlist: user.wishlist
        });
    } catch (err) {
        console.error("Wishlist error:", err);
        res.status(500).json({ success: false, error: "Server error" });
    }
});

app.get("/my-wishlist", isLoggedIn, async (req, res) => {
    try {
        const user = await User.findById(req.session.user._id).populate("wishlist");
        if (!user) {
            req.flash("error", "User not found");
            return res.redirect("/login");
        }
        res.render("users/wishlist", { wishlist: user.wishlist });
    } catch (err) {
        console.error("Wishlist error:", err);
        req.flash("error", "Error loading wishlist");
        res.redirect("/home");
    }
});
// ✅ NEW ROUTE TO SHOW INDIVIDUAL LISTING WITH COMMENTS
app.get("/home/:id", isLoggedIn, async (req, res) => {
    try {
        const listing = await Listing.findById(req.params.id)
            .populate({
                path: 'comments',
                populate: { path: 'user', select: 'name phone' }
            });

        if (!listing) {
            req.flash("error", "Listing not found");
            return res.redirect("/home");
        }

        res.render("listings/show", { listing });
    } catch (err) {
        console.error("Error loading listing:", err);
        req.flash("error", "Something went wrong");
        res.redirect("/home");
    }
});


// ✅ FIXED /api/locations route
app.get("/api/locations", async (req, res) => {
    try {
        const { city } = req.query;
        if (!city) return res.json([]);

        const locations = await Listing.distinct("location", {
            city: { $regex: new RegExp(`^${city.trim()}$`, "i") }
        });

        res.json([...new Set(locations.map(l => l?.trim()).filter(Boolean))]);
    } catch (err) {
        console.error("Locations API error:", err);
        res.status(500).json([]);
    }
});

// API to get user wishlist
app.get("/api/user/wishlist", isLoggedIn, async (req, res) => {
    try {
        const user = await User.findById(req.session.user._id).select("wishlist");
        res.json({ wishlist: user?.wishlist || [] });
    } catch (err) {
        console.error("Wishlist API error:", err);
        res.status(500).json({ error: "Server error" });
    }
});




// Connect to MongoDB and start server
mongoose.connect(mongo_url)
    .then(() => {
        console.log("✅ Connected to MongoDB");
        app.listen(8090, () => {
            console.log("🚀 Server running at http://localhost:8090");
        });
    })
    .catch(err => {
        console.error("MongoDB connection error:", err);
        process.exit(1);
    });
