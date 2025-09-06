const twilio = require('twilio');

class TwilioService {
  constructor() {
    const accountSid = process.env.TWILIO_SID;
    const authToken = process.env.TWILIO_TOKEN;
    this.twilioPhone = process.env.TWILIO_PHONE;
    
    if (!accountSid || !authToken || !this.twilioPhone) {
      throw new Error('Twilio configuration is incomplete. Please check your environment variables.');
    }
    
    this.client = twilio(accountSid, authToken);
  }
  
  /**
   * Send SMS message
   * @param {string} to - Phone number to send to
   * @param {string} message - Message content
   * @returns {Promise<object>} Twilio message response
   */
  async sendSMS(to, message) {
    try {
      console.log(`Sending SMS to ${to}: ${message}`);
      
      const messageResponse = await this.client.messages.create({
        body: message,
        from: this.twilioPhone,
        to: to
      });
      
      console.log('SMS sent successfully:', messageResponse.sid);
      return {
        success: true,
        messageId: messageResponse.sid,
        status: messageResponse.status
      };
    } catch (error) {
      console.error('Twilio SMS Error:', error);
      throw new Error(`Failed to send SMS: ${error.message}`);
    }
  }
  
  /**
   * Send OTP via SMS
   * @param {string} phoneNumber - Phone number to send OTP to
   * @param {string} otp - OTP code
   * @returns {Promise<object>} Send result
   */
  async sendOTP(phoneNumber, otp) {
    const message = `Your EduConsult verification code is: ${otp}. This code will expire in 10 minutes. Do not share this code with anyone.`;
    
    try {
      const result = await this.sendSMS(phoneNumber, message);
      return result;
    } catch (error) {
      // Check if it's a trial account verification error
      if (error.message.includes('unverified') && error.message.includes('Trial accounts')) {
        throw new Error(`TRIAL_ACCOUNT_LIMITATION: The phone number ${phoneNumber} is not verified in your Twilio trial account. Please verify this number at twilio.com/console/phone-numbers/verified or upgrade to a paid account.`);
      }
      
      throw new Error(`Failed to send OTP: ${error.message}`);
    }
  }
  
  /**
   * Validate phone number format
   * @param {string} phoneNumber - Phone number to validate
   * @returns {boolean} Is valid phone number
   */
  isValidPhoneNumber(phoneNumber) {
    // Basic phone number validation
    // Should start with + and contain 10-15 digits
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    return phoneRegex.test(phoneNumber);
  }
  
  /**
   * Format phone number to E.164 format
   * @param {string} phoneNumber - Phone number to format
   * @returns {string} Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    if (!phoneNumber) {
      throw new Error('Phone number is required');
    }

    // Remove all non-digit characters
    const digits = phoneNumber.replace(/\D/g, '');
    
    // If it already has + and looks valid, return as is
    if (phoneNumber.startsWith('+') && digits.length >= 10 && digits.length <= 15) {
      return phoneNumber;
    }
    
    // Handle Indian numbers (10 digits starting with 6-9, or 11 digits starting with 91)
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      return `+91${digits}`;
    }
    
    // If it's 11 digits starting with 91 (Indian country code), add +
    if (digits.length === 11 && digits.startsWith('91')) {
      return `+${digits}`;
    }
    
    // If it's 12 digits starting with 91, add +
    if (digits.length === 12 && digits.startsWith('91')) {
      return `+${digits}`;
    }
    
    // If it's a 10-digit US number, add +1
    if (digits.length === 10 && /^[2-9]/.test(digits)) {
      return `+1${digits}`;
    }
    
    // If it's an 11-digit number starting with 1 (US), add +
    if (digits.length === 11 && digits.startsWith('1')) {
      return `+${digits}`;
    }
    
    // For other formats, assume it needs + prefix
    if (digits.length >= 10 && digits.length <= 15) {
      return `+${digits}`;
    }
    
    throw new Error('Invalid phone number format');
  }
}

module.exports = TwilioService;
