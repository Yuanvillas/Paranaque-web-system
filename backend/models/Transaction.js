const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  bookId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  copyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BookCopy',
    default: null
  },
  copyNumber: {
    type: String,
    default: null
  },
  sourceReservationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    default: null
  },
  userEmail: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['borrow', 'reserve'],
    required: true
  },  status: {
    type: String,
    enum: ['active', 'completed', 'cancelled', 'expired', 'pending', 'approved', 'rejected'],
    required: true
  },
  approvedBy: {
    type: String
  },
  approvalDate: {
    type: Date
  },
  rejectionReason: {
    type: String
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  pickupReminderSent: {
    type: Boolean,
    default: false
  },
  pickupReminderSentAt: {
    type: Date,
    default: null
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  returnDate: {
    type: Date
  },
  bookTitle: {
    type: String,
    required: true
  },
  dismissed: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

module.exports = mongoose.model('Transaction', transactionSchema);
