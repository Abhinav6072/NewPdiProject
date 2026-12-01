const express = require('express');
const Notification = require('../models/Notification');
const SupportTicket = require('../models/SupportTicket');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/notifications', async (req, res) => {
  const notifications = await Notification.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(30);
  res.json({ notifications });
});

router.patch('/notifications/:id/read', async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, { isRead: true });
  res.json({ message: 'Marked as read' });
});

router.get('/tickets', async (req, res) => {
  const tickets = await SupportTicket.find({
    $or: [{ user: req.user.id }, { email: req.user.email.toLowerCase() }],
  }).sort({ createdAt: -1 });
  res.json({ tickets });
});

router.post('/tickets', async (req, res) => {
  try {
    const { subject, message, bookingId = '' } = req.body;
    if (!subject || !message) return res.status(400).json({ message: 'Subject and message are required' });
    const ticket = await SupportTicket.create({
      user: req.user.id,
      name: req.user.name,
      email: req.user.email,
      bookingId,
      subject,
      message,
    });
    res.status(201).json({ message: 'Support ticket created', ticket });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
