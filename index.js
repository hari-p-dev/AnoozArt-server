import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from root directory
const envPath = path.resolve(__dirname, '../.env');
dotenv.config({ path: envPath });

console.log(`[Server] Loading environment from: ${envPath}`);
console.log(`[Server] SMTP User: ${process.env.SMTP_USER}`);
console.log(`[Server] Receiver Email: ${process.env.RECEIVER_EMAIL}`);

const app = express();
const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Nodemailer Transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Verify SMTP Connection
transporter.verify((error) => {
  if (error) {
    console.error('SMTP Connection Error:', error);
  } else {
    console.log('Server is ready to take messages');
    console.log(`Configured to send emails to: ${process.env.RECEIVER_EMAIL}`);
  }
});

// Contact API Endpoint
app.post('/api/contact', async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Please provide name, email, and message.' });
  }

  const mailOptions = {
    from: `"${name}" <${process.env.SMTP_USER}>`,
    to: process.env.RECEIVER_EMAIL,
    replyTo: email,
    subject: `New Message from AnoozArt - ${name}`,
    text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
      <p>👋 Hello,</p>
        <h2>New Message from AnoozArt</h2>
        <p>You have received a new message from AnoozArt contact form:</p>
        <p><strong>Name:</strong> ${name}</p>
        <p>📧<strong>Email:</strong> ${email}</p>
        <hr />
        <p>💬<strong>Message:</strong></p>
        <p style="white-space: pre-wrap;">${message}</p>
        <p style="font-size:12px; color:gray;">
         🚀 This message was sent via your website contact form.
        </p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email successfully sent to: ${process.env.RECEIVER_EMAIL}`);
    res.status(200).json({ success: true, message: 'Message sent successfully!' });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send message. Please try again later.' });
  }
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
