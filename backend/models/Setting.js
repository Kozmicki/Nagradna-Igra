const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema({
  _id: { type: String, default: 'contest' },
  predictionsCloseMinutes: {
    type: Number,
    required: true,
    min: 0,
    max: 1440,
    default: 60
  }
}, { timestamps: true });

module.exports = mongoose.model('Setting', settingSchema);
