require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/user.model');

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME || 'System Admin';
  const email = (process.env.ADMIN_EMAIL || 'admin@example.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

  try {
    await connectDB();

    let admin = await User.findOne({ email });
    if (admin) {
      admin.role = 'admin';
      admin.isVerified = true;
      admin.isActive = true;
      await admin.save();
      console.log(`Existing user ${email} ensured as verified active admin.`);
    } else {
      admin = await User.create({
        name,
        email,
        password,
        role: 'admin',
        isVerified: true,
        isActive: true,
      });
      console.log(`Admin user created: ${admin.email}`);
    }
  } catch (err) {
    console.error('Error seeding admin user:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
