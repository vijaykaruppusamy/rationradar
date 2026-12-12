const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    item: { type: String, required: true },
    type: { type: String, enum: ['out_of_stock', 'available', 'wrong_info'], required: true },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reportSchema.index({ shop: 1, item: 1, type: 1, resolved: 1, createdAt: -1 });

module.exports = mongoose.model('Report', reportSchema);