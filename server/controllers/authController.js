const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const sendAuthResponse = (user, res, status = 200) => {
  res.status(status).json({
    token: generateToken(user._id),
    user: {
      id: user._id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
    },
  });
};

// POST /api/auth/register
exports.register = async (req, res) => {
  try {
    const { name, phone, email, password, role } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ message: 'Name, phone and password are required' });
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      return res.status(400).json({ message: 'Enter a valid 10-digit Indian phone number' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const exists = await User.findOne({ phone });
    if (exists) {
      return res.status(400).json({ message: 'Phone number already registered' });
    }

    // Public register: only customer or owner. Admin is set manually in DB.
    const safeRole = role === 'owner' ? 'owner' : 'customer';

    const user = await User.create({ name, phone, email, password, role: safeRole });
    sendAuthResponse(user, res, 201);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ message: 'Phone and password are required' });
    }

    const user = await User.findOne({ phone }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid phone or password' });
    }

    sendAuthResponse(user, res);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};