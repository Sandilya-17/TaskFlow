const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['upcoming', 'overdue'],
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  }
}, { timestamps: true });

reminderSchema.index({
  task: 1,
  recipient: 1,
  type: 1,
  dueDate: 1
}, { unique: true });

module.exports = mongoose.model(
  'Reminder',
  reminderSchema
);
