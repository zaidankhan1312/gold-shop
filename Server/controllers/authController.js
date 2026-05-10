// ============================================================
// controllers/authController.js
// ============================================================
import jwt from 'jsonwebtoken';
import SuperAdmin from '../models/SuperAdmin.js';
import Admin from '../models/Admin.js';
import Customer from '../models/Customer.js';

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const findUserByEmail = async (email) => {
  let user = await SuperAdmin.findOne({ email });
  if (user) return { user, role: 'super_admin' };

  user = await Admin.findOne({ email });
  if (user) return { user, role: 'admin' };

  user = await Customer.findOne({ email });
  if (user) return { user, role: 'customer' };

  return null;
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const userData = await findUserByEmail(email);

    if (!userData) return res.status(401).json({ message: 'Invalid email or password' });

    const { user, role } = userData;

    if (role !== 'customer' && user.isActive === false) {
      return res.status(401).json({ message: 'Account is deactivated. Contact super admin.' });
    }

    if (role === 'customer') {
      if (user.status === 'rejected') return res.status(401).json({ message: 'Your account was rejected. Please contact the shop.' });
      if (user.status === 'pending') return res.status(401).json({ message: 'Account pending approval. Please wait for admin approval.' });
      if (!user.isActive) return res.status(401).json({ message: 'Account not active. Contact admin.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = generateToken(user._id, role);

    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role,
      isActive: user.isActive,
      ...(role === 'admin' && {
        shopName: user.shopName,
        shopLogo: user.shopLogo,
        phoneNumber: user.phoneNumber,
        diff_24k: user.diff_24k,
        diff_2385k: user.diff_2385k,
      }),
      ...(role === 'customer' && {
        phoneNumber: user.phoneNumber,
        whatsappNumber: user.whatsappNumber,
        status: user.status,
        isTrusted: user.isTrusted,
      }),
    };

    res.status(200).json({ success: true, message: 'Login successful', token, user: userResponse });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getCurrentUser = async (req, res) => {
  try {
    let user;
    if (req.user.role === 'super_admin') user = await SuperAdmin.findById(req.user.id).select('-password');
    else if (req.user.role === 'admin') user = await Admin.findById(req.user.id).select('-password');
    else user = await Customer.findById(req.user.id).select('-password');

    res.status(200).json({ success: true, user, role: req.user.role });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password required' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    let user;
    if (req.user.role === 'super_admin') user = await SuperAdmin.findById(req.user.id);
    else if (req.user.role === 'admin') user = await Admin.findById(req.user.id);
    else user = await Customer.findById(req.user.id);

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};