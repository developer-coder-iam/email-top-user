const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

const router = express.Router();

/* Generate OTP */
const generateOTP = () =>
  Math.floor(100000 + Math.random() * 900000).toString();

/* SEND OTP */
router.post('/send-otp', async (req, res) => {
  const { email } = req.body;

  if (!email) return res.status(400).json({ message: 'Email required' });

  const otp = generateOTP();
  const expiry = Date.now() + 5 * 60 * 1000;

  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({ email, otp, otpExpiry: expiry });
  } else {
    user.otp = otp;
    user.otpExpiry = expiry;
    await user.save();
  }
  await sendEmail(email, otp);
  res.json({ message: 'OTP sent to email' });
});

/* VERIFY OTP */
router.post('/verify-otp', async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user || user.otp !== otp)
    return res.status(400).json({ message: 'Invalid OTP' });

  if (user.otpExpiry < Date.now())
    return res.status(400).json({ message: 'OTP expired' });

  user.isVerified = true;
  user.otp = null;
  user.otpExpiry = null;
  await user.save();

  const token = jwt.sign(
    { userId: user._id },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({ message: 'Login successful', token });
});

module.exports = router;
