const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Report = require('../models/Report');

const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const STATUSES = ['available', 'low', 'out'];

// Helper: owner's shop
const getOwnerShop = (userId) => Shop.findOne({ owner: userId });

// Helper: tell favourite users that stock arrived (with 30 min spam prevention)
const notifyFavourites = async (shop, items) => {
  const users = await User.find({ favouriteShops: shop._id }).select('_id');
  if (!users.length) return 0;

  const message = `${shop.name}: ${items.join(', ')} stock vandhuduchu!`;

  // Skip if same message was already sent in the last 30 minutes
  const since = new Date(Date.now() - 30 * 60 * 1000);
  const recent = await Notification.findOne({
    shop: shop._id,
    message,
    createdAt: { $gte: since },
  });
  if (recent) return 0;

  await Notification.insertMany(
    users.map((u) => ({
      user: u._id,
      shop: shop._id,
      message,
      kind: 'stock_arrived',
      items,
    }))
  );
  return users.length;
};

// PUT /api/stock/my  (owner) - update one or many items
// body: { "items": [ { "item": "rice", "status": "available" }, ... ] }
exports.updateStock = async (req, res) => {
  try {
    const shop = await getOwnerShop(req.user._id);
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }

    for (const i of items) {
      if (!ITEMS.includes(i.item)) {
        return res.status(400).json({ message: `Invalid item: ${i.item}` });
      }
      if (!STATUSES.includes(i.status)) {
        return res.status(400).json({ message: `Invalid status for ${i.item}` });
      }
    }

    // Find which items just became available (for notification)
    const existing = await Stock.find({ shop: shop._id });
    const prev = {};
    existing.forEach((s) => (prev[s.item] = s.status));
    const newlyAvailable = items
      .filter((i) => i.status === 'available' && prev[i.item] !== 'available')
      .map((i) => i.item);

    await Promise.all(
      items.map((i) =>
        Stock.findOneAndUpdate(
          { shop: shop._id, item: i.item },
          { status: i.status, quantity: i.quantity },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        )
      )
    );

    const availableItems = items.filter((i) => i.status === 'available').map((i) => i.item);
    if (availableItems.length) {
      await Report.updateMany(
        { shop: shop._id, item: { $in: availableItems }, type: 'out_of_stock', resolved: false },
        { resolved: true }
      );
    }

    let notified = 0;
    if (newlyAvailable.length && shop.verified) {
      notified = await notifyFavourites(shop, newlyAvailable);
    }

    const stock = await Stock.find({ shop: shop._id });
    res.json({ stock, notified });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/stock/my/arrived (owner) - "new stock arrived" button
// body (optional): { "items": ["rice","sugar"] }  (default: all items)
exports.stockArrived = async (req, res) => {
  try {
    const shop = await getOwnerShop(req.user._id);
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const items = (req.body && req.body.items) || ITEMS;
    if (!Array.isArray(items) || !items.every((i) => ITEMS.includes(i))) {
      return res.status(400).json({ message: 'Invalid items list' });
    }

    await Promise.all(
      items.map((item) =>
        Stock.findOneAndUpdate(
          { shop: shop._id, item },
          { status: 'available' },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        )
      )
    );

    await Report.updateMany(
      { shop: shop._id, item: { $in: items }, type: 'out_of_stock', resolved: false },
      { resolved: true }
    );

    const notified = shop.verified ? await notifyFavourites(shop, items) : 0;
    const stock = await Stock.find({ shop: shop._id });
    res.json({ message: 'Stock arrival announced', stock, notified });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/stock/my (owner)
exports.getMyStock = async (req, res) => {
  try {
    const shop = await getOwnerShop(req.user._id);
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });
    const stock = await Stock.find({ shop: shop._id });
    res.json({ stock });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/stock/shop/:shopId (public)
exports.getShopStock = async (req, res) => {
  try {
    const shop = await Shop.findById(req.params.shopId);
    if (!shop || !shop.verified) {
      return res.status(404).json({ message: 'Shop not found' });
    }
    const rows = await Stock.find({ shop: shop._id });
    const byItem = {};
    rows.forEach((r) => (byItem[r.item] = r));

    // Always return all 5 items (default: out, never updated)
    const stock = ITEMS.map((item) => ({
      item,
      status: byItem[item] ? byItem[item].status : 'out',
      lastUpdated: byItem[item] ? byItem[item].updatedAt : null,
    }));

    res.json({ shop: { id: shop._id, name: shop.name }, stock });
  } catch (err) {
    console.error('getShopStock error:', err);
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};