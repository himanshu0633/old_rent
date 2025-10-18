const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const commentSchema = new Schema({
    text: { type: String, required: true },
    user: {
        type: Schema.Types.ObjectId,
        ref: "User"
    },
    listing: {
        type: Schema.Types.ObjectId,
        ref: "Listing"
    }
}, { timestamps: true });

// ✅ Prevent OverwriteModelError
const Comment = mongoose.models.Comment || mongoose.model("Comment", commentSchema);

module.exports = Comment;
