// ============================================================
// seeders/SuperAdminSeeder.js
// ============================================================
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import SuperAdmin from '../models/SuperAdmin.js';
import connectDB from '../config/database.js';

dotenv.config();

const createSuperAdmin = async () => {
  try {
    await connectDB();

    const existing = await SuperAdmin.findOne({ email: process.env.SA_EMAIL || 'superadmin@goldchain.pk' });
    if (existing) {
      console.log('✅ Super Admin already exists:', existing.email);
      process.exit(0);
    }

    const sa = await SuperAdmin.create({
      name: process.env.SA_NAME || 'Super Admin',
      email: process.env.SA_EMAIL || 'superadmin@goldchain.pk',
      password: process.env.SA_PASSWORD || 'SuperAdmin@123!',
      shopName: 'GoldChain HQ',
    });

    console.log('✅ Super Admin created:');
    console.log({ name: sa.name, email: sa.email, password: process.env.SA_PASSWORD || 'SuperAdmin@123!' });
    console.log('\n⚠️  CHANGE YOUR PASSWORD AFTER FIRST LOGIN!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeder error:', error.message);
    process.exit(1);
  }
};

createSuperAdmin();
