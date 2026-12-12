const mongoose = require('mongoose');

const recurringTaskSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  template: {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium'
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    labels: [String],
    estimatedHours: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: true
  },
  interval: {
    type: Number,
    default: 1,
    min: 1,
    max: 365,
    validate: Number.isInteger
  },
  nextRun: {
    type: Date,
    required: true
  },
  lastRun: {
    type: Date,
    default: null
  },
  endDate: {
    type: Date,
    default: null
  },
  active: {
    type: Boolean,
    default: true
  },
  generatedCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

recurringTaskSchema.index({
  active: 1,
  nextRun: 1
});

recurringTaskSchema.index({ project: 1 });

module.exports = mongoose.model(
  'RecurringTask',
  recurringTaskSchema
);
