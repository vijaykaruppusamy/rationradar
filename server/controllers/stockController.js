const Shop = require('../models/Shop');
const Stock = require('../models/Stock');
const User = require('../models/User');
const Notification = require('../models/Notification');
const Report = require('../models/Report');
const {
  ITEMS,
  STATUSES,
  NOTIF_COOLDOWN_MS,
  REPORT_THRESHOLD,
  REPORT_WINDOW_MS,
} = require('../utils/constants');

const getOwnerShop = (userId) => Shop.findOne({ owner: userId });

/**
 * Notify users who favourited this shop when stock arrives, skipping duplicates within 30 minutes.
 */
const notifyFavourites = async (shop, items) => {
  if (!items.length) return { notified: 0, cooldownActive: false };

  const users = await User.find({ favouriteShops: shop._id }).select('_id');
  if (!users.length) return { notified: 0, cooldownActive: false };

  const message = `${shop.name}: ${items.join(', ')} stock vandhuduchu!`;

  const since = new Date(Date.now() - NOTIF_COOLDOWN_MS);
  const recent = await Notification.findOne({
    shop: shop._id,
    message,
    createdAt: { $gte: since },
  });
  if (recent) return { notified: 0, cooldownActive: true };

  await Notification.insertMany(
    users.map((u) => ({
      user: u._id,
      shop: shop._id,
      message,
      kind: 'stock_arrived',
      items,
    }))
  );
  return { notified: users.length, cooldownActive: false };
};

const parseQuantity = (raw) => {
  if (raw === undefined || raw === null || raw === '') return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) return Number.NaN;
  return Math.round(num * 100) / 100;
};

// PUT /api/stock/my (owner) - update one or many items
exports.updateStock = async (req, res) => {
  try {
    const shop = await getOwnerShop(req.user._id);
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const { items } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }

    const parsedItems = [];
    for (const i of items) {
      if (!ITEMS.includes(i.item)) {
        return res.status(400).json({ message: `Invalid item: ${i.item}` });
      }
      if (!STATUSES.includes(i.status)) {
        return res.status(400).json({ message: `Invalid status for ${i.item}` });
      }
      const quantity = parseQuantity(i.quantity);
      if (Number.isNaN(quantity)) {
        return res.status(400).json({ message: `Invalid quantity for ${i.item}` });
      }
      parsedItems.push({ item: i.item, status: i.status, quantity, hasQuantity: i.quantity !== undefined });
    }

    const existing = await Stock.find({ shop: shop._id });
    const prev = {};
    existing.forEach((s) => (prev[s.item] = s.status));

    const newlyAvailable = parsedItems
      .filter((i) => i.status === 'available' && prev[i.item] !== 'available')
      .map((i) => i.item);

    await Promise.all(
      parsedItems.map((i) => {
        const updateDoc = { status: i.status };
        if (i.hasQuantity) updateDoc.quantity = i.quantity;
        return Stock.findOneAndUpdate(
          { shop: shop._id, item: i.item },
          updateDoc,
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      })
    );

    const availableItems = parsedItems.filter((i) => i.status === 'available').map((i) => i.item);
    if (availableItems.length) {
      await Report.updateMany(
        { shop: shop._id, item: { $in: availableItems }, type: 'out_of_stock', resolved: false },
        { resolved: true }
      );
    }

    let notifResult = { notified: 0, cooldownActive: false };
    if (newlyAvailable.length && shop.verified) {
      notifResult = await notifyFavourites(shop, newlyAvailable);
    }

    const stock = await Stock.find({ shop: shop._id });
    res.json({ stock, notified: notifResult.notified, cooldownActive: notifResult.cooldownActive });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/stock/my/arrived (owner) - "new stock arrived" button
exports.stockArrived = async (req, res) => {
  try {
    const shop = await getOwnerShop(req.user._id);
    if (!shop) return res.status(404).json({ message: 'No shop found for this owner' });

    const items = (req.body && req.body.items) || ITEMS;
    if (!Array.isArray(items) || items.length === 0 || !items.every((i) => ITEMS.includes(i))) {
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

    const notifResult = shop.verified
      ? await notifyFavourites(shop, items)
      : { notified: 0, cooldownActive: false };

    const stock = await Stock.find({ shop: shop._id });
    res.json({
      message: 'Stock arrival announced',
      stock,
      notified: notifResult.notified,
      cooldownActive: notifResult.cooldownActive,
    });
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

    const since = new Date(Date.now() - REPORT_WINDOW_MS);
    const [rows, openReports] = await Promise.all([
      Stock.find({ shop: shop._id }),
      Report.aggregate([
        {
          $match: {
            shop: shop._id,
            type: 'out_of_stock',
            resolved: false,
            createdAt: { $gte: since },
          },
        },
        { $group: { _id: '$item', users: { $addToSet: '$user' } } },
        { $project: { count: { $size: '$users' } } },
      ]),
    ]);

    const byItem = {};
    rows.forEach((r) => (byItem[r.item] = r));

    const reportsByItem = {};
    openReports.forEach((r) => (reportsByItem[r._id] = r.count));

    const stock = ITEMS.map((item) => ({
      item,
      status: byItem[item] ? byItem[item].status : 'out',
      quantity: byItem[item]?.quantity ?? null,
      lastUpdated: byItem[item] ? byItem[item].updatedAt : null,
      reportCount: reportsByItem[item] || 0,
      threshold: REPORT_THRESHOLD,
    }));

    res.json({ shop: { id: shop._id, name: shop.name }, stock });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid shop id' });
    }
    res.status(500).json({ message: err.message });
  }
};
