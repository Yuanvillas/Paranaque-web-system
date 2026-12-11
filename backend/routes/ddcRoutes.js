const express = require('express');
const DDCSubject = require('../models/DDCSubject');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const subjects = await DDCSubject.find({}).sort({ code: 1, name: 1 }).lean();
    res.json({ subjects });
  } catch (err) {
    console.error('Failed to fetch custom DDC subjects:', err);
    res.status(500).json({ error: 'Failed to fetch DDC subjects' });
  }
});

router.post('/', async (req, res) => {
  try {
    const code = String(req.body.code || '').trim();
    const name = String(req.body.name || '').trim();

    if (!/^\d{3}(?:\.\d+)?$/.test(code)) {
      return res.status(400).json({ error: 'DDC code must be three digits, with optional decimal subdivisions (example: 959.9)' });
    }
    if (!name) {
      return res.status(400).json({ error: 'Subject name is required' });
    }

    const label = `${code} ${name}`;
    const subject = await DDCSubject.findOneAndUpdate(
      { label: { $regex: `^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' } },
      { code, name, label },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ subject, label });
  } catch (err) {
    console.error('Failed to save custom DDC subject:', err);
    res.status(500).json({ error: 'Failed to save DDC subject' });
  }
});

module.exports = router;
