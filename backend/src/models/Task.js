const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    default: '',
  },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'done'],
    default: 'todo',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium',
  },
  startDate: {
    type: Date,
    default: null
  },
  milestone: {
    type: Boolean,
    default: false
  },
  dueDate: {
    type: Date,
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true,
  },
  labels: { type: [String], default: [] },
  checklist: [{ text: String, done: { type: Boolean, default: false } }],
  estimatedHours: { type: Number, default: 0, min: 0 },
  loggedHours: { type: Number, default: 0, min: 0 },
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, { timestamps: true });

taskSchema.index({ project: 1, status: 1 });
taskSchema.index({ assignee: 1, status: 1 });
taskSchema.index({ project: 1, dueDate: 1 });



taskSchema.add({
  parentTask: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null
  }
});

taskSchema.index({ project: 1, parentTask: 1 });

taskSchema.add({
  recurrenceKey: String
});

taskSchema.index(
  { recurrenceKey: 1 },
  { unique: true, sparse: true }
);

taskSchema.add({
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }]
});

taskSchema.index({ project: 1, dependencies: 1 });

module.exports = mongoose.model('Task', taskSchema);