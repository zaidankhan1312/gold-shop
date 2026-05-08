import mongoose from 'mongoose';
import dotenv from 'dotenv';
import SuperAdmin from '../models/SuperAdmin.js';
import connectDB from '../config/database.js';

dotenv.config();

const createSuperAdmin = async () => {
  try {
    await connectDB();

    // Check if super admin already exists
    const superAdminExists = await SuperAdmin.findOne({ email: 'superadmin@example.com' });
    
    if (superAdminExists) {
      console.log('Super Admin already exists:');
      console.log({
        name: superAdminExists.name,
        email: superAdminExists.email,
        role: 'super_admin',
      });
      process.exit(0);
    }

    // Create super admin
    const superAdmin = await SuperAdmin.create({
      name: 'Super Admin',
      email: 'superadmin@example.com',
      password: 'SuperAdmin123!',
    });

    console.log('✅ Super Admin created successfully in superadmins collection:');
    console.log({
      name: superAdmin.name,
      email: superAdmin.email,
      password: 'SuperAdmin123!',
      role: 'super_admin',
      collection: 'superadmins'
    });
    console.log('\n⚠️  Please change the password after first login!');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating super admin:', error);
    process.exit(1);
  }
};

createSuperAdmin();