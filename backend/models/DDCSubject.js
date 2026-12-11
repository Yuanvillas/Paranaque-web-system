const mongoose = require('mongoose');

const ddcSubjectSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    trim: true,
    match: /^\d{3}(?:\.\d+)?$/
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  label: {
    type: String,
    required: true,
    trim: true,
    unique: true
  }
}, {
  timestamps: true
});

ddcSubjectSchema.index({ code: 1, name: 1 });

module.exports = mongoose.model('DDCSubject', ddcSubjectSchema);
