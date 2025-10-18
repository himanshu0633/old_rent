const express = require("express");
const router = express.Router();
const User = require("../models/user");
const bcrypt = require("bcryptjs");

// Signup Route
router.get("/signup", (req, res) => {
    res.render("auth/signup");
});

router.post("/signup", async (req, res) => {
    const { name, email, phone, username, password } = req.body;
    try {
        const user = new User({ name, email, phone, username, password });
        await user.save();
        req.flash("success", "Signup successful. Please login.");
        res.redirect("/login");
    } catch (err) {
        console.log(err);
        req.flash("error", "Signup failed. Email/username might already exist.");
        res.redirect("/signup");
    }
});

// Login Route
router.get("/login", (req, res) => {
    res.render("auth/login");
});

// Login Route
router.post("/login", async (req, res) => {
    const { username, password } = req.body;

    const user = await User.findOne({ username });
    if (!user) {
        req.flash("error", "Invalid username or password.");
        return res.redirect("/login");
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
        req.flash("error", "Invalid username or password.");
        return res.redirect("/login");
    }

    // ✅ Store user._id also
    req.session.user = {
        _id: user._id, // 👈 important
        name: user.name,
        username: user.username,
        email: user.email
    };

    req.flash("success", `Welcome back, ${user.name}!`);
    res.redirect("/home");
});



// Logout Route
router.get("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
});

module.exports = router;
