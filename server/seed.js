require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Shop = require('./models/Shop');
const Stock = require('./models/Stock');

const MADURAI_SHOPS = [
  {
    shopCode: 'MDU-AN-001',
    name: 'TNCSC Fair Price Shop - Anna Nagar',
    address: '80 Feet Road, Near Ambiga Theatre, Anna Nagar, Madurai 625020',
    area: 'Anna Nagar',
    coordinates: [78.1463, 9.9195],
    timings: { open: '09:00', close: '17:00' },
    holidays: ['Sunday'],
    crowdLevel: 'medium',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 420 },
      { item: 'sugar', status: 'available', quantity: 110 },
      { item: 'dal', status: 'low', quantity: 28 },
      { item: 'oil', status: 'available', quantity: 95 },
      { item: 'wheat', status: 'out', quantity: 0 },
    ],
  },
  {
    shopCode: 'MDU-KK-002',
    name: 'Co-op Ration Store - KK Nagar',
    address: 'East 2nd Street, Near Wakf Board College, KK Nagar, Madurai 625020',
    area: 'KK Nagar',
    coordinates: [78.1494, 9.9325],
    timings: { open: '08:30', close: '16:30' },
    holidays: ['Sunday'],
    crowdLevel: 'low',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 560 },
      { item: 'sugar', status: 'low', quantity: 22 },
      { item: 'dal', status: 'available', quantity: 84 },
      { item: 'oil', status: 'available', quantity: 120 },
      { item: 'wheat', status: 'available', quantity: 150 },
    ],
  },
  {
    shopCode: 'MDU-GP-003',
    name: 'Amudham Fair Price Shop - Goripalayam',
    address: 'Alagar Kovil Main Road, Goripalayam Junction, Madurai 625002',
    area: 'Goripalayam',
    coordinates: [78.1288, 9.9329],
    timings: { open: '09:00', close: '17:30' },
    holidays: ['Sunday'],
    crowdLevel: 'high',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'low', quantity: 45 },
      { item: 'sugar', status: 'available', quantity: 90 },
      { item: 'dal', status: 'out', quantity: 0 },
      { item: 'oil', status: 'low', quantity: 18 },
      { item: 'wheat', status: 'available', quantity: 110 },
    ],
  },
  {
    shopCode: 'MDU-SM-004',
    name: 'Madurai Central Co-op Shop - Simmakkal',
    address: 'North Veli Street, Simmakkal, Madurai 625001',
    area: 'Simmakkal',
    coordinates: [78.1194, 9.9262],
    timings: { open: '09:00', close: '17:00' },
    holidays: ['Sunday'],
    crowdLevel: 'medium',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 380 },
      { item: 'sugar', status: 'available', quantity: 140 },
      { item: 'dal', status: 'available', quantity: 75 },
      { item: 'oil', status: 'out', quantity: 0 },
      { item: 'wheat', status: 'low', quantity: 30 },
    ],
  },
  {
    shopCode: 'MDU-TP-005',
    name: 'TNCSC Ration Centre - Teppakulam',
    address: 'Mariamman Teppakulam West Street, Madurai 625009',
    area: 'Teppakulam',
    coordinates: [78.1462, 9.9114],
    timings: { open: '09:00', close: '17:00' },
    holidays: ['Sunday'],
    crowdLevel: 'low',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 500 },
      { item: 'sugar', status: 'available', quantity: 130 },
      { item: 'dal', status: 'available', quantity: 90 },
      { item: 'oil', status: 'available', quantity: 105 },
      { item: 'wheat', status: 'available', quantity: 160 },
    ],
  },
  {
    shopCode: 'MDU-AP-006',
    name: 'PDS Fair Price Shop - Arapalayam',
    address: 'Arapalayam Cross Road, Near Bus Stand, Madurai 625016',
    area: 'Arapalayam',
    coordinates: [78.1038, 9.9278],
    timings: { open: '09:00', close: '16:30' },
    holidays: ['Sunday'],
    crowdLevel: 'high',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 290 },
      { item: 'sugar', status: 'out', quantity: 0 },
      { item: 'dal', status: 'low', quantity: 16 },
      { item: 'oil', status: 'available', quantity: 70 },
      { item: 'wheat', status: 'out', quantity: 0 },
    ],
  },
  {
    shopCode: 'MDU-SL-007',
    name: 'Sellur Co-op Fair Price Shop',
    address: '50 Feet Road, Sellur, Madurai 625002',
    area: 'Sellur',
    coordinates: [78.1172, 9.9395],
    timings: { open: '09:00', close: '17:00' },
    holidays: ['Sunday'],
    crowdLevel: 'low',
    isClosedToday: true,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 310 },
      { item: 'sugar', status: 'available', quantity: 80 },
      { item: 'dal', status: 'available', quantity: 65 },
      { item: 'oil', status: 'low', quantity: 19 },
      { item: 'wheat', status: 'available', quantity: 95 },
    ],
  },
  {
    shopCode: 'MDU-TN-008',
    name: 'Thirunagar TNCSC Ration Shop',
    address: '2nd Stop, GST Main Road, Thirunagar, Madurai 625006',
    area: 'Thirunagar',
    coordinates: [78.0558, 9.8825],
    timings: { open: '09:00', close: '17:00' },
    holidays: ['Sunday'],
    crowdLevel: 'low',
    isClosedToday: false,
    verified: true,
    stock: [
      { item: 'rice', status: 'available', quantity: 470 },
      { item: 'sugar', status: 'available', quantity: 115 },
      { item: 'dal', status: 'available', quantity: 92 },
      { item: 'oil', status: 'available', quantity: 88 },
      { item: 'wheat', status: 'low', quantity: 25 },
    ],
  },
];

async function upsertUser({ name, phone, email, password, role }) {
  let user = await User.findOne({ phone });
  if (!user) {
    user = await User.create({ name, phone, email, password, role });
  }
  return user;
}

async function seed() {
  const shouldReset = process.argv.includes('--reset');
  await connectDB();

  if (shouldReset) {
    console.log('Resetting sample Madurai shop data...');
    const codes = MADURAI_SHOPS.map((s) => s.shopCode);
    const existingShops = await Shop.find({ shopCode: { $in: codes } }).select('_id');
    const ids = existingShops.map((s) => s._id);
    await Stock.deleteMany({ shop: { $in: ids } });
    await Shop.deleteMany({ _id: { $in: ids } });
  }

  const demoPass = process.env.SEED_PASSWORD || 'Ration@123';

  await upsertUser({
    name: 'RationRadar Admin',
    phone: '9000000001',
    email: 'admin@rationradar.local',
    password: demoPass,
    role: 'admin',
  });

  await upsertUser({
    name: 'Meenakshi Customer',
    phone: '9000000002',
    email: 'customer@rationradar.local',
    password: demoPass,
    role: 'customer',
  });

  for (let idx = 0; idx < MADURAI_SHOPS.length; idx += 1) {
    const entry = MADURAI_SHOPS[idx];
    const ownerPhone = `900000010${idx + 1}`;
    const owner = await upsertUser({
      name: `${entry.area} Shop Owner`,
      phone: ownerPhone,
      email: `owner${idx + 1}@rationradar.local`,
      password: demoPass,
      role: 'owner',
    });

    const shop = await Shop.findOneAndUpdate(
      { shopCode: entry.shopCode },
      {
        shopCode: entry.shopCode,
        name: entry.name,
        owner: owner._id,
        address: entry.address,
        area: entry.area,
        location: { type: 'Point', coordinates: entry.coordinates },
        timings: entry.timings,
        holidays: entry.holidays,
        isClosedToday: entry.isClosedToday,
        crowdLevel: entry.crowdLevel,
        verified: entry.verified,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Promise.all(
      entry.stock.map((s) =>
        Stock.findOneAndUpdate(
          { shop: shop._id, item: s.item },
          { status: s.status, quantity: s.quantity },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        )
      )
    );
  }

  console.log(`Seeded ${MADURAI_SHOPS.length} Madurai ration shops successfully.`);
  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
