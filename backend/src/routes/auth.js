const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');
const TwilioService = require('../services/twilioService');
const nodemailer = require('nodemailer');

const router = express.Router();
const prisma = new PrismaClient();

// Initialize Twilio service
const twilioService = new TwilioService();

// Initialize email service
// Initialize email service
const emailTransporter = nodemailer.createTransport({
  service: 'gmail', // Using Gmail service
  host: 'smtp.gmail.com',
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  },
  tls: {
    rejectUnauthorized: false
  }
});

// Verify email transporter configuration
emailTransporter.verify((error, success) => {
  if (error) {
    console.log('❌ Email transporter configuration error:', error);
  } else {
    console.log('✅ Email transporter is ready to send messages');
  }
});

// In-memory OTP storage (in production, use Redis or database)
const otpStorage = new Map();

// Generate random 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP function using Twilio
const sendOTP = async (phoneNumber, otp) => {
  try {
    const result = await twilioService.sendOTP(phoneNumber, otp);
    console.log(`📱 OTP sent to ${phoneNumber}: ${otp} (MessageId: ${result.messageId})`);
    return result;
  } catch (error) {
    console.error('Failed to send OTP:', error.message);
    throw error;
  }
};

// Send Email OTP function
const sendEmailOTP = async (email, otp, purpose = 'verification') => {
  try {
    console.log(`📧 Attempting to send email to: ${email}`);
    console.log(`📧 Email configuration - User: ${process.env.EMAIL_USER}`);
    
    const subject = purpose === 'verification' ? 'Email Verification OTP - EduAdvise' : 'Password Reset OTP - EduAdvise';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #670067; margin: 0;">EduAdvise</h1>
          <p style="color: #666; margin: 5px 0;">Educational Counseling Platform</p>
        </div>
        
        <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h2 style="color: #333; margin-top: 0;">Your Verification Code</h2>
          <p style="color: #555; font-size: 16px;">
            ${purpose === 'verification' ? 'Please use the following code to verify your email address:' : 'Please use the following code to reset your password:'}
          </p>
          
          <div style="background-color: white; padding: 20px; text-align: center; margin: 20px 0; border: 2px dashed #670067; border-radius: 8px;">
            <div style="color: #670067; font-size: 32px; font-weight: bold; letter-spacing: 5px; font-family: 'Courier New', monospace;">
              ${otp}
            </div>
          </div>
          
          <div style="background-color: #fff2cc; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
              <strong>⏰ Important:</strong> This code will expire in 10 minutes for security reasons.
            </p>
          </div>
        </div>
        
        <div style="margin: 30px 0; padding: 20px; background-color: #f0f8ff; border-radius: 8px;">
          <h3 style="color: #333; margin-top: 0;">Security Tips:</h3>
          <ul style="color: #555; margin: 10px 0; padding-left: 20px;">
            <li>Never share this code with anyone</li>
            <li>EduAdvise will never ask for this code via phone or email</li>
            <li>If you didn't request this code, please ignore this email</li>
          </ul>
        </div>
        
        <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
        
        <div style="text-align: center; color: #666; font-size: 12px;">
          <p>This email was sent from EduAdvise Educational Counseling Platform</p>
          <p>If you have any questions, please contact our support team</p>
          <p style="margin-top: 20px;">
            <strong>EduAdvise Team</strong><br>
            <a href="mailto:support@eduadvise.com" style="color: #670067;">support@eduadvise.com</a>
          </p>
        </div>
      </div>
    `;

    const mailOptions = {
      from: {
        name: 'EduAdvise Platform',
        address: process.env.EMAIL_USER
      },
      to: email,
      subject: subject,
      html: html,
      text: `Your EduAdvise verification code is: ${otp}. This code will expire in 10 minutes. If you didn't request this code, please ignore this email.`
    };

    console.log(`📧 Sending email with subject: ${subject}`);
    const result = await emailTransporter.sendMail(mailOptions);
    console.log(`✅ Email sent successfully! MessageId: ${result.messageId}`);
    console.log(`📧 Email sent to ${email}: OTP = ${otp}`);
    
    return {
      messageId: result.messageId,
      accepted: result.accepted,
      rejected: result.rejected
    };
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    console.error('❌ Error details:', {
      code: error.code,
      command: error.command,
      response: error.response,
      responseCode: error.responseCode
    });
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

// @route   POST /api/auth/check-phone
// @desc    Check if phone number is already registered
// @access  Public
router.post('/check-phone', [
  body('phoneNumber').notEmpty().withMessage('Phone number is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    let { phoneNumber } = req.body;

    // Format phone number using Twilio service first
    try {
      phoneNumber = twilioService.formatPhoneNumber(phoneNumber);
    } catch (formatError) {
      return res.status(400).json({
        error: 'Invalid phone number format',
        message: 'Please provide a valid phone number'
      });
    }

    // Validate formatted phone number
    if (!twilioService.isValidPhoneNumber(phoneNumber)) {
      return res.status(400).json({
        error: 'Invalid phone number format',
        message: 'Please provide a valid phone number in international format'
      });
    }

    // Check if phone number already exists
    const existingUser = await prisma.user.findFirst({
      where: { phoneNumber }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Phone number already in use',
        message: 'This phone number is already registered. Please use a different number or sign in.'
      });
    }

    res.json({
      success: true,
      message: 'Phone number is available',
      phoneNumber: phoneNumber // Return formatted phone number
    });

  } catch (error) {
    console.error('Check phone error:', error);
    res.status(500).json({
      error: 'Failed to check phone number',
      details: error.message
    });
  }
});

// @route   POST /api/auth/check-email
// @desc    Check if email is already registered
// @access  Public
router.post('/check-email', [
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email } = req.body;

    // Check if email already exists
    const existingUser = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim() }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Email already in use',
        message: 'This email is already registered. Please use a different email or sign in.',
        exists: true
      });
    }

    res.json({
      success: true,
      message: 'Email is available',
      exists: false,
      email: email.toLowerCase().trim()
    });

  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({
      error: 'Failed to check email',
      details: error.message
    });
  }
});

// @route   POST /api/auth/send-otp
// @desc    Send OTP to email for student registration
// @access  Public
router.post('/send-otp', [
  body('email').isEmail().withMessage('Please provide a valid email address')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const email = req.body.email.toLowerCase().trim();

    // Check if email already exists
    const existingUser = await prisma.user.findFirst({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Email already in use',
        message: 'This email is already registered. Please use a different email or sign in.'
      });
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store OTP in memory (use database/Redis in production)
    otpStorage.set(email, {
      otp,
      expiresAt,
      attempts: 0,
      verified: false
    });

    // Send OTP via email
    try {
      await sendEmailOTP(email, otp, 'verification');
      
      res.json({
        success: true,
        message: 'OTP sent successfully to your email address',
        email: email,
        expiresIn: 600 // 10 minutes in seconds
      });
    } catch (emailError) {
      // Remove OTP from storage if email failed
      otpStorage.delete(email);
      
      console.error('Email sending error:', emailError);
      return res.status(500).json({
        error: 'Failed to send OTP',
        message: 'Unable to send verification code. Please try again.',
        details: emailError.message
      });
    }

  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({
      error: 'Failed to send OTP',
      details: error.message
    });
  }
});

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP for email
// @access  Public
router.post('/verify-otp', [
  body('email').isEmail().withMessage('Please provide a valid email address'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email: rawEmail, otp } = req.body;
    const email = rawEmail.toLowerCase().trim();

    // Get stored OTP
    const storedOtpData = otpStorage.get(email);

    if (!storedOtpData) {
      return res.status(400).json({
        error: 'OTP not found',
        message: 'Please request a new OTP'
      });
    }

    // Check if OTP is expired
    if (new Date() > storedOtpData.expiresAt) {
      otpStorage.delete(email);
      return res.status(400).json({
        error: 'OTP expired',
        message: 'OTP has expired. Please request a new one.'
      });
    }

    // Check attempts limit
    if (storedOtpData.attempts >= 3) {
      otpStorage.delete(email);
      return res.status(400).json({
        error: 'Too many attempts',
        message: 'Too many incorrect attempts. Please request a new OTP.'
      });
    }

    // Verify OTP
    if (storedOtpData.otp !== otp) {
      storedOtpData.attempts += 1;
      otpStorage.set(email, storedOtpData);
      
      return res.status(400).json({
        error: 'Invalid OTP',
        message: `Incorrect OTP. ${3 - storedOtpData.attempts} attempts remaining.`
      });
    }

    // Mark as verified
    storedOtpData.verified = true;
    storedOtpData.verifiedAt = new Date();
    otpStorage.set(email, storedOtpData);

    res.json({
      success: true,
      message: 'OTP verified successfully'
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({
      error: 'Failed to verify OTP',
      details: error.message
    });
  }
});

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP to email
// @access  Public
router.post('/resend-otp', [
  body('email').isEmail().withMessage('Please provide a valid email address')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const email = req.body.email.toLowerCase().trim();
    
    // Check if email already exists
    const existingUser = await prisma.user.findFirst({
      where: { email }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'Email already in use',
        message: 'This email is already registered.'
      });
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store new OTP
    otpStorage.set(email, {
      otp,
      expiresAt,
      attempts: 0,
      verified: false
    });

    // Send OTP via email
    try {
      await sendEmailOTP(email, otp, purpose);
      
      res.json({
        success: true,
        message: 'OTP resent successfully to your email address',
        email: email,
        expiresIn: 600
      });
    } catch (emailError) {
      // Remove OTP from storage if email failed
      otpStorage.delete(email);
      
      console.error('Email sending error:', emailError);
      return res.status(500).json({
        error: 'Failed to resend OTP',
        message: 'Unable to resend verification code to your email. Please try again.',
        details: emailError.message
      });
    }

  } catch (error) {
    console.error('Resend OTP error:', error);
    res.status(500).json({
      error: 'Failed to resend OTP',
      details: error.message
    });
  }
});

// @route   POST /api/auth/send-email-otp
// @desc    Send OTP to email for verification
// @access  Public
router.post('/send-email-otp', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('purpose').optional().isIn(['verification', 'reset_password']).withMessage('Invalid purpose')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, purpose = 'verification' } = req.body;

    // Check if email already exists (for verification, not for password reset)
    if (purpose === 'verification') {
      const existingUser = await prisma.user.findFirst({
        where: { email }
      });

      if (existingUser) {
        return res.status(409).json({
          error: 'Email already in use',
          message: 'This email is already registered. Please use a different email or sign in.'
        });
      }
    } else if (purpose === 'reset_password') {
      // For password reset, email must exist
      const existingUser = await prisma.user.findFirst({
        where: { email }
      });

      if (!existingUser) {
        return res.status(404).json({
          error: 'Email not found',
          message: 'No account found with this email address.'
        });
      }
    }

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store OTP in memory
    otpStorage.set(`email_${email}`, {
      otp,
      expiresAt,
      attempts: 0,
      verified: false,
      purpose
    });

    // Send OTP via email
    try {
      await sendEmailOTP(email, otp, purpose);
      
      res.json({
        success: true,
        message: 'OTP sent successfully to your email address',
        email: email,
        expiresIn: 600 // 10 minutes in seconds
      });
    } catch (emailError) {
      // Remove OTP from storage if email failed
      otpStorage.delete(`email_${email}`);
      
      res.status(500).json({
        error: 'Failed to send email',
        message: 'Unable to send OTP to your email address. Please try again or check your email.'
      });
    }

  } catch (error) {
    console.error('Send email OTP error:', error);
    res.status(500).json({
      error: 'Failed to send email OTP',
      details: error.message
    });
  }
});

// @route   POST /api/auth/verify-email-otp
// @desc    Verify email OTP
// @access  Public
router.post('/verify-email-otp', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, otp } = req.body;

    // Get stored OTP
    const storedOtpData = otpStorage.get(`email_${email}`);

    if (!storedOtpData) {
      return res.status(400).json({
        error: 'OTP not found',
        message: 'Please request a new OTP'
      });
    }

    // Check if OTP is expired
    if (new Date() > storedOtpData.expiresAt) {
      otpStorage.delete(`email_${email}`);
      return res.status(400).json({
        error: 'OTP expired',
        message: 'OTP has expired. Please request a new one.'
      });
    }

    // Check attempts limit
    if (storedOtpData.attempts >= 3) {
      otpStorage.delete(`email_${email}`);
      return res.status(400).json({
        error: 'Too many attempts',
        message: 'Too many incorrect attempts. Please request a new OTP.'
      });
    }

    // Verify OTP
    if (storedOtpData.otp !== otp) {
      storedOtpData.attempts += 1;
      otpStorage.set(`email_${email}`, storedOtpData);
      
      return res.status(400).json({
        error: 'Invalid OTP',
        message: `Incorrect OTP. ${3 - storedOtpData.attempts} attempts remaining.`
      });
    }

    // Mark as verified
    storedOtpData.verified = true;
    storedOtpData.verifiedAt = new Date();
    otpStorage.set(`email_${email}`, storedOtpData);

    res.json({
      success: true,
      message: 'Email OTP verified successfully',
      purpose: storedOtpData.purpose
    });

  } catch (error) {
    console.error('Verify email OTP error:', error);
    res.status(500).json({
      error: 'Failed to verify email OTP',
      details: error.message
    });
  }
});

// @route   POST /api/auth/resend-email-otp
// @desc    Resend email OTP
// @access  Public
router.post('/resend-email-otp', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('purpose').optional().isIn(['verification', 'reset_password']).withMessage('Invalid purpose')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email, purpose = 'verification' } = req.body;

    // Same validation as send-email-otp
    if (purpose === 'verification') {
      const existingUser = await prisma.user.findFirst({
        where: { email }
      });

      if (existingUser) {
        return res.status(409).json({
          error: 'Email already in use',
          message: 'This email is already registered.'
        });
      }
    }

    // Generate new OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Store new OTP
    otpStorage.set(`email_${email}`, {
      otp,
      expiresAt,
      attempts: 0,
      verified: false,
      purpose
    });

    // Send OTP via email
    try {
      await sendEmailOTP(email, otp, purpose);
      
      res.json({
        success: true,
        message: 'OTP resent successfully to your email address',
        email: email,
        expiresIn: 600
      });
    } catch (emailError) {
      // Remove OTP from storage if email failed
      otpStorage.delete(`email_${email}`);
      
      res.status(500).json({
        error: 'Failed to send email',
        message: 'Unable to resend OTP to your email address. Please try again.'
      });
    }

  } catch (error) {
    console.error('Resend email OTP error:', error);
    res.status(500).json({
      error: 'Failed to resend email OTP',
      details: error.message
    });
  }
});

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Validation rules
const registerValidation = [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('usernameEmail').trim().notEmpty().withMessage('Username/Email is required'),
  body('email').isEmail().withMessage('Please provide a valid email address'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const loginValidation = [
  body('usernameEmail').trim().notEmpty().withMessage('Username/Email is required'),
  body('password').notEmpty().withMessage('Password is required')
];

// @route   POST /api/auth/register
// @desc    Register a new student (after OTP verification)
// @access  Public
router.post('/register', registerValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { firstName, lastName, usernameEmail, email, password } = req.body;

    // Check if email OTP was verified
    const normalizedEmail = email.toLowerCase().trim();
    const storedOtpData = otpStorage.get(normalizedEmail);
    if (!storedOtpData || !storedOtpData.verified) {
      return res.status(400).json({
        error: 'Email not verified',
        message: 'Please verify your email with OTP first'
      });
    }

    // Check if OTP verification is not too old (30 minutes)
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    if (storedOtpData.verifiedAt < thirtyMinutesAgo) {
      otpStorage.delete(normalizedEmail);
      return res.status(400).json({
        error: 'OTP verification expired',
        message: 'Email verification has expired. Please verify again.'
      });
    }

    // Determine if input is email or username
    const isEmail = usernameEmail.includes('@');
    
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { email: isEmail ? usernameEmail : undefined },
          { username: !isEmail ? usernameEmail : undefined },
          ...(isEmail ? [{ username: usernameEmail }] : [{ email: usernameEmail }])
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({
        error: 'User already exists',
        message: 'A user with this email or username already exists'
      });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user (only students can register through frontend)
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: isEmail ? usernameEmail : normalizedEmail,
        username: !isEmail ? usernameEmail : null,
        password: hashedPassword,
        role: 'STUDENT',
        status: 'ACTIVE'
      }
    });

    // Create student profile
    await prisma.studentProfile.create({
      data: {
        userId: user.id
      }
    });

    // Clean up OTP data
    otpStorage.delete(normalizedEmail);

    // Generate token
    const token = generateToken(user.id);

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    res.status(201).json({
      message: 'Registration successful',
      token,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        phoneNumber: user.phoneNumber,
        role: user.role,
        dashboardUrl: '/student-dashboard'
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Registration failed',
      details: error.message
    });
  }
});

// @route   POST /api/auth/login
// @desc    Smart login - detects role and redirects accordingly
// @access  Public
router.post('/login', loginValidation, async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { usernameEmail, password } = req.body;

    // Find user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: usernameEmail },
          { username: usernameEmail }
        ]
      },
      include: {
        studentProfile: true,
        counselorProfile: true
      }
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Check if account is active
    if (user.status !== 'ACTIVE') {
      return res.status(401).json({
        error: 'Account is not active. Please contact administrator.'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user.id);

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    // Determine dashboard URL based on role
    let dashboardUrl;
    switch (user.role) {
      case 'ADMIN':
        dashboardUrl = '/admin-dashboard';
        break;
      case 'COUNSELOR':
        dashboardUrl = '/counselor-dashboard';
        break;
      case 'STUDENT':
        dashboardUrl = '/student-dashboard';
        break;
      default:
        dashboardUrl = '/dashboard';
    }

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
        role: user.role,
        phoneNumber: user.phoneNumber,
        lastLoginAt: user.lastLoginAt,
        dashboardUrl
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      details: error.message
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // In a production app, you might want to blacklist the token
    // For now, we'll just return a success message
    res.json({
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      details: error.message
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user info
// @access  Private
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        username: true,
        phoneNumber: true,
        role: true,
        status: true,
        profilePicture: true,
        createdAt: true,
        lastLoginAt: true
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    res.json({
      user
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user information',
      details: error.message
    });
  }
});

// @route   POST /api/auth/test-email
// @desc    Test email configuration (development only)
// @access  Public
router.post('/test-email', [
  body('email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({
        error: 'Test endpoint not available in production'
      });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { email } = req.body;
    const testOTP = '123456';

    console.log(`🧪 Testing email configuration...`);
    console.log(`📧 Test email to: ${email}`);
    console.log(`🔧 Email config: ${process.env.EMAIL_USER ? 'EMAIL_USER set' : 'EMAIL_USER not set'}`);
    console.log(`🔧 Email pass: ${process.env.EMAIL_PASS ? 'EMAIL_PASS set' : 'EMAIL_PASS not set'}`);

    try {
      const result = await sendEmailOTP(email, testOTP, 'verification');
      
      res.json({
        success: true,
        message: 'Test email sent successfully!',
        details: {
          messageId: result.messageId,
          accepted: result.accepted,
          rejected: result.rejected
        }
      });
    } catch (emailError) {
      console.error('❌ Test email failed:', emailError);
      res.status(500).json({
        error: 'Test email failed',
        message: emailError.message,
        details: {
          code: emailError.code,
          command: emailError.command,
          response: emailError.response
        }
      });
    }

  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({
      error: 'Test email failed',
      details: error.message
    });
  }
});

// @route   PUT /api/auth/change-password
// @desc    Change user password
// @access  Private
router.put('/change-password', [
  authenticateToken,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        error: 'Current password is incorrect'
      });
    }

    // Hash new password
    const saltRounds = 12;
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedNewPassword }
    });

    res.json({
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      details: error.message
    });
  }
});

module.exports = router;
