const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "smilingshine08@gmail.com",
    pass: "dgmpabhhhoqpsolz"
  },
  // Performance optimizations for faster delivery
  pool: true, // Use connection pooling
  maxConnections: 5, // Maximum number of connections
  maxMessages: 100, // Maximum messages per connection
  rateDelta: 1000, // Rate limit in milliseconds
  rateLimit: 5, // Rate limit messages per second
  // Connection settings for faster delivery
  connectionTimeout: 60000, // 60 seconds connection timeout
  greetingTimeout: 30000, // 30 seconds greeting timeout
  socketTimeout: 60000, // 60 seconds socket timeout
  // Priority settings
  priority: 'high', // Set high priority for faster processing
  // Disable unnecessary features for speed
  disableFileAccess: true,
  disableWebAccess: true,
  // Use direct transport for faster delivery
  direct: false, // Keep false for Gmail (requires SMTP)
  // Enable connection reuse
  secure: true,
  tls: {
    rejectUnauthorized: false // Slightly faster but less secure
  }
});

// Generate 6-digit OTP
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Store OTPs temporarily (in production, use Redis or database)
const otpStore = new Map();

const sendEmail = async (to, subject, text) => {
  const startTime = Date.now();
  
  const mailOptions = {
    from: "smilingshine08@gmail.com",
    to,
    subject,
    text,
    // Headers for faster processing
    headers: {
      'X-Priority': '1', // High priority
      'X-MS-Mail-Priority': 'High',
      'Importance': 'high',
      'X-Mailer': 'ScrapRoute Fast OTP',
      'Precedence': 'bulk' // Reduce processing by spam filters
    },
    // Optimize message options
    encoding: 'utf-8', // Use UTF-8 encoding
    // Disable unnecessary features for speed
    disableUrlAccess: true,
    disableFileAccess: true
  };

  try {
    console.log('Attempting to send email to:', to);
    console.log('Subject:', subject);
    console.log('Start time:', new Date().toISOString());
    
    const info = await transporter.sendMail(mailOptions);
    const endTime = Date.now();
    const deliveryTime = endTime - startTime;
    
    console.log("Email sent successfully:", info.response);
    console.log("Message ID:", info.messageId);
    console.log("Delivery time:", deliveryTime + "ms");
    console.log("End time:", new Date().toISOString());
    
    return { 
      success: true, 
      messageId: info.messageId,
      deliveryTime: deliveryTime 
    };
  } catch (error) {
    const endTime = Date.now();
    const deliveryTime = endTime - startTime;
    
    console.error("Email sending failed after", deliveryTime + "ms:", error);
    console.error("Error details:", {
      code: error.code,
      message: error.message,
      response: error.response
    });
    
    return { 
      success: false, 
      error: error.message,
      deliveryTime: deliveryTime 
    };
  }
};

// Verify email transporter is working
const verifyEmailTransporter = async () => {
  try {
    await transporter.verify();
    console.log("Email transporter is ready to send emails");
    return true;
  } catch (error) {
    console.error("Email transporter verification failed:", error);
    return false;
  }
};

// Send OTP email
const sendOTPEmail = async (to, otp) => {
  const subject = "ScrapRoute - Email Verification OTP";
  const text = `Your OTP for email verification is: ${otp}\n\nThis OTP will expire in 5 minutes.\n\nIf you didn't request this, please ignore this email.`;
  
  return await sendEmail(to, subject, text);
};

// Send password reset email
const sendPasswordResetEmail = async (to, resetToken) => {
  const resetUrl = `http://localhost:5173/reset-password?token=${resetToken}`;
  const text = `You requested a password reset. Click the link below to reset your password:\n\n${resetUrl}\n\nThis link will expire in 15 minutes.\n\nIf you didn't request this, please ignore this email.`;
  
  return await sendEmail(to, subject, text);
};

module.exports = {
  sendEmail,
  sendOTPEmail,
  sendPasswordResetEmail,
  generateOTP,
  otpStore,
  verifyEmailTransporter
};