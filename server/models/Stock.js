const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema(
  {
    shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
    item: {
      type: String,
      required: true,
      enum: ['rice', 'sugar', 'dal', 'oil', 'wheat'],
    },
    status: { type: String, enum: ['available', 'low', 'out'], default: 'out' },
    quantity: { type: Number },
  },
  { timestamps: true }
);

stockSchema.index({ shop: 1, item: 1 }, { unique: true });

module.exports = mongoose.model('Stock', stockSchema);