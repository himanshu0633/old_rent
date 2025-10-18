const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const listingSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    image: {
        filename: { type: String },
        url: { type: String, required: true }
    },
    price: { type: Number, required: true },
    city: { type: String, required: true },
    location: { type: String, required: true },
    state: String,
    country: { type: String, required: true },
    roomType: {
        type: String,
        required: true,
        enum: ['1BHK', '2BHK', '3BHK', 'Room Set','PG','Luxury'],  // Enum for room types
    },
    // ✅ Comment references only, no embedded schema
    comments: [
        {
            type: Schema.Types.ObjectId,
            ref: "Comment"
        }
    ]
});

// Normalize city and location before saving
listingSchema.pre("save", function (next) {
    if (this.city && typeof this.city === "string") {
        this.city = this.city.trim().toLowerCase();  // Ensure city is stored in lowercase
    }
    if (this.location && typeof this.location === "string") {
        this.location = this.location.trim().toLowerCase();  // Ensure location is stored in lowercase
    }
    next();
});

module.exports = mongoose.model("Listing", listingSchema);
