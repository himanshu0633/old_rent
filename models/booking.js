const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema({
    listing: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Listing"
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    phone: String,
    aadhaarImage: {
        filename: String,
        url: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("Booking", bookingSchema);
