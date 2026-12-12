const mongoose = require('mongoose');

const shopSchema = new mongoose.Schema(
  {
    shopCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    address: { type: String, required: true },
    area: { type: String, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    timings: {
      open: { type: String, default: '09:00' },
      close: { type: String, default: '17:00' },
    },
    holidays: [{ type: String }],
    isClosedToday: { type: Boolean, default: false },
    crowdLevel: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
    verified: { type: Boolean, default: false },
    viewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

shopSchema.index({ location: '2dsphere' });
shopSchema.index({ verified: 1, area: 1 });

module.exports = mongoose.model('Shop', shopSchema);