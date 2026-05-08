import jwt from 'jsonwebtoken';
import SuperAdmin from '../models/SuperAdmin.js';
import Admin from '../models/Admin.js';
import Customer from '../models/Customer.js';

// Generate JWT Token
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// Find user by email across all collections
const findUserByEmail = async (email) => {
  // Check SuperAdmin
  let user = await SuperAdmin.findOne({ email });
  if (user) return { user, role: 'super_admin', model: SuperAdmin };
  
  // Check Admin
  user = await Admin.findOne({ email });
  if (user) return { user, role: 'admin', model: Admin };
  
  // Check Customer
  user = await Customer.findOne({ email });
  if (user) return { user, role: 'customer', model: Customer };
  
  return null;
};

// @desc    Login user (Super Admin, Admin, or Customer)
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email and password are provided
    if (!email || !password) {
      return res.status(400).json({ 
        message: 'Please provide email and password' 
      });
    }

    // Find user in any collection
    const userData = await findUserByEmail(email);
    
    if (!userData) {
      return res.status(401).json({ 
        message: 'Invalid email or password' 
      });
    }

    const { user, role, model } = userData;

    // Check if user is active
    if (user.isActive === false) {
      return res.status(401).json({ 
        message: 'Your account is deactivated. Please contact super admin.' 
      });
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    
    if (!isPasswordMatch) {
      return res.status(401).json({ 
        message: 'Invalid email or password' 
      });
    }

    // Generate token
    const token = generateToken(user._id, role);

    // Prepare user response based on role
    let userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: role,
      isActive: user.isActive,
    };

    // Add role-specific fields
    if (role === 'admin') {
      userResponse.shopName = user.shopName;
      userResponse.priceDifference = user.priceDifference;
      userResponse.phoneNumber = user.phoneNumber;
    }

    // Send response
    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message 
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
export const getCurrentUser = async (req, res) => {
  try {
    let user;
    
    if (req.user.role === 'super_admin') {
      user = await SuperAdmin.findById(req.user.id).select('-password');
    } else if (req.user.role === 'admin') {
      user = await Admin.findById(req.user.id).select('-password');
    } else {
      user = await Customer.findById(req.user.id).select('-password');
    }
    
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ 
      message: 'Server error', 
      error: error.message 
    });
  }
};