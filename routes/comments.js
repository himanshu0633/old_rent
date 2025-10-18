const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Comment = require('../models/comment');
const Listing = require('../models/listing');

// Middleware: Check if user is logged in
const isLoggedIn = (req, res, next) => {
    if (!req.session.user) {
        req.flash("error", "You must be logged in to access this page.");
        return res.redirect("/login");
    }
    next();
};

// Middleware: Check if user is admin
const isAdmin = (req, res, next) => {
    const user = req.session.user;
    if (!user || user.username !== "himanshu@1234") {
        req.flash("error", "Admin access only.");
        return res.redirect("/login");
    }
    next();
};

///////////////////////////////////////////////////////////////
// ✅ ADMIN ROUTES
///////////////////////////////////////////////////////////////

// Admin: Fetch all comments
router.get('/admin/comments', isLoggedIn, isAdmin, async (req, res) => {
    try {
        const comments = await Comment.find({})
            .populate('user', 'name phone')
            .populate('listing', 'title');
        res.render('admin/comments', { comments });
    } catch (err) {
        console.error("Error fetching comments:", err);
        res.status(500).send("Error loading comments.");
    }
});

// Admin: Delete a comment
router.post('/comments/:id/delete', isLoggedIn, isAdmin, async (req, res) => {
    try {
        const comment = await Comment.findByIdAndDelete(req.params.id);

        if (comment) {
            await Listing.updateOne(
                { _id: comment.listing },
                { $pull: { comments: comment._id } }
            );
        }

        req.flash("success", "Comment deleted successfully.");
        res.redirect('/admin/comments');
    } catch (err) {
        console.error("Error deleting comment:", err);
        req.flash("error", "Error deleting comment.");
        res.redirect('/admin/comments');
    }
});

// Admin: Update a comment
router.post('/comments/:id', isLoggedIn, isAdmin, async (req, res) => {
    const { text } = req.body;
    try {
        const updatedComment = await Comment.findByIdAndUpdate(
            req.params.id,
            { text },
            { new: true }
        );

        if (!updatedComment) {
            req.flash("error", "Comment not found.");
        } else {
            req.flash("success", "Comment updated successfully.");
        }

        res.redirect('/admin/comments');
    } catch (err) {
        console.error("Error updating comment:", err);
        req.flash("error", "Failed to update comment.");
        res.redirect('/admin/comments');
    }
});

///////////////////////////////////////////////////////////////
// ✅ USER ROUTE: POST COMMENT ON LISTING
///////////////////////////////////////////////////////////////

router.post('/home/listings/:listingId/comments', isLoggedIn, async (req, res) => {
    const { listingId } = req.params;
    const { text } = req.body;

    console.log("\n========== 📩 New Comment Request ==========");
    console.log("✅ Route HIT: POST /listings/" + listingId + "/comments");
    console.log("✏️ Received Comment Text:", text);
    console.log("👤 Logged In User:", req.session.user?.name, "| ID:", req.session.user?._id);
    console.log("🔎 Checking if listing exists...");

    try {
        const listing = await Listing.findById(listingId);

        if (!listing) {
            console.log("❌ Listing NOT FOUND for ID:", listingId);
            return res.status(404).json({ success: false, message: "Listing not found" });
        }

        console.log("✅ Listing found:", listing.title);

        const comment = new Comment({
            text,
            user: req.session.user._id,
            listing: listingId,
            createdAt: new Date()
        });

        console.log("🛠️ Saving comment to DB...");

        await comment.save();

        await Listing.findByIdAndUpdate(listingId, {
            $push: { comments: comment._id }
        });

        const populatedComment = await Comment.findById(comment._id).populate('user', 'name phone');

        console.log("✅ Comment saved and populated successfully:");
        console.log(populatedComment);
        console.log("============================================\n");

        // ✅ Smart response based on request type
        if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
            res.json({ success: true, comment: populatedComment });
        } else {
            res.redirect(`/home/${listingId}`);
        }

    } catch (err) {
        console.error("🔥 ERROR in saving comment:", err);
        console.log("============================================\n");

        if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
            res.status(500).json({ success: false, message: "Server error" });
        } else {
            res.status(500).send("Server error");
        }
    }
});



module.exports = router;
