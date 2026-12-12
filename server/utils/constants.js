const ITEMS = ['rice', 'sugar', 'dal', 'oil', 'wheat'];
const STATUSES = ['available', 'low', 'out'];
const CROWD_LEVELS = ['low', 'medium', 'high'];
const REPORT_TYPES = ['out_of_stock', 'available', 'wrong_info'];
const REPORT_THRESHOLD = 3;
const REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;
const NOTIF_COOLDOWN_MS = 30 * 60 * 1000;

/**
 * Convert an array of Stock documents into a normalized 5-item object keyed by item name.
 */
const buildStockMap = (stockRows = []) => {
  const byItem = {};
  stockRows.forEach((row) => {
    byItem[row.item] = row;
  });

  const stock = {};
  ITEMS.forEach((item) => {
    const row = byItem[item];
    stock[item] = {
      status: row ? row.status : 'out',
      quantity: row && row.quantity !== undefined && row.quantity !== null ? row.quantity : null,
      lastUpdated: row ? row.updatedAt : null,
    };
  });

  return stock;
};

const countAvailableItems = (stockMap) =>
  ITEMS.filter((item) => stockMap[item]?.status === 'available').length;

module.exports = {
  ITEMS,
  STATUSES,
  CROWD_LEVELS,
  REPORT_TYPES,
  REPORT_THRESHOLD,
  REPORT_WINDOW_MS,
  NOTIF_COOLDOWN_MS,
  buildStockMap,
  countAvailableItems,
};
