const nodemailer = require('nodemailer');
require('dotenv').config();

async function testEmailConfig() {
  console.log('🧪 Testing email configuration...\n');
  
  // Check environment variables
  console.log('📋 Environment Check:');
  console.log(`EMAIL_USER: ${process.env.EMAIL_USER ? '✅ Set' : '❌ Not set'}`);
  console.log(`EMAIL_PASS: ${process.env.EMAIL_PASS ? '✅ Set' : '❌ Not set'}`);
  console.log(`EMAIL_USER value: ${process.env.EMAIL_USER}`);
  console.log(`EMAIL_PASS length: ${process.env.EMAIL_PASS ? process.env.EMAIL_PASS.length : 0} characters\n`);

  // Create transporter
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    },
    tls: {
      rejectUnauthorized: false
    }
  });

  try {
    // Verify transporter
    console.log('🔍 Verifying transporter configuration...');
    const isVerified = await transporter.verify();
    console.log('✅ Transporter verified successfully!\n');

    // Send test email
    console.log('📧 Sending test email...');
    const testEmail = {
      from: {
        name: 'EduAdvise Test',
        address: process.env.EMAIL_USER
      },
      to: process.env.EMAIL_USER, // Send to yourself for testing
      subject: 'EduAdvise Email Test',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #670067;">Email Configuration Test</h2>
          <p>If you receive this email, your email configuration is working correctly!</p>
          <div style="background-color: #f0f8ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p><strong>Test Details:</strong></p>
            <ul>
              <li>Sender: ${process.env.EMAIL_USER}</li>
              <li>Time: ${new Date().toISOString()}</li>
              <li>Service: Gmail SMTP</li>
            </ul>
          </div>
          <p>✅ Email configuration is working properly!</p>
        </div>
      `,
      text: 'EduAdvise email configuration test - If you receive this, your email setup is working!'
    };

    const result = await transporter.sendMail(testEmail);
    console.log('✅ Test email sent successfully!');
    console.log(`📩 Message ID: ${result.messageId}`);
    console.log(`📧 Accepted: ${result.accepted}`);
    console.log(`❌ Rejected: ${result.rejected}`);

  } catch (error) {
    console.error('❌ Email test failed:');
    console.error(`Error: ${error.message}`);
    console.error(`Code: ${error.code}`);
    console.error(`Command: ${error.command}`);
    console.error(`Response: ${error.response}`);
    
    // Common error solutions
    console.log('\n🔧 Common Solutions:');
    if (error.code === 'EAUTH') {
      console.log('• Check if you\'re using an App Password (not regular Gmail password)');
      console.log('• Enable 2FA on Gmail and generate an App Password');
      console.log('• Make sure "Less secure app access" is enabled (if not using App Password)');
    }
    if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
      console.log('• Check your internet connection');
      console.log('• Verify firewall/antivirus settings');
      console.log('• Try different SMTP settings');
    }
    console.log('• Double-check EMAIL_USER and EMAIL_PASS in .env file');
    console.log('• Make sure .env file is in the correct location');
  }
}

// Run the test
testEmailConfig();
