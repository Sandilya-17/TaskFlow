const { z } = require('zod');

// Auth validators
const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username must be at least 3 characters'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// Project validators
const projectExtras = { category: z.string().trim().max(80).optional(), dueDate: z.string().datetime({ offset: true }).nullable().optional() };
const createProjectSchema = z.object({
  team: z.string().regex(/^[a-fA-F0-9]{24}$/).nullable().optional(),
  ...projectExtras,
  name: z.string().trim().min(1, 'Project name is required'),
  description: z.string().trim().optional().default(''),
});

const updateProjectSchema = z.object({
  ...projectExtras,
  name: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
});

// Task validators
const taskExtras = {
  startDate: z.string().datetime({ offset: true }).nullable().optional(),
  milestone: z.boolean().optional(),
  dependencies: z.array(
    z.string().regex(/^[a-fA-F0-9]{24}$/)
  ).max(50).optional(),
  parentTask: z.string()
    .regex(/^[a-fA-F0-9]{24}$/)
    .nullable()
    .optional(),
 labels: z.array(z.string().trim().min(1).max(50)).max(20).optional(), checklist: z.array(z.object({ text: z.string().trim().min(1).max(300), done: z.boolean() })).max(100).optional(), estimatedHours: z.number().min(0).max(100000).optional(), loggedHours: z.number().min(0).max(100000).optional() };
const createTaskSchema = z.object({
  ...taskExtras,
  title: z.string().trim().min(1, 'Task title is required'),
  description: z.string().trim().optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z.string().datetime({ offset: true }).optional(),
  project: z.string().min(1, 'project id is required'),
  assignee: z.string().optional(),
});

const updateTaskSchema = z.object({
  ...taskExtras,
  title: z.string().trim().min(1).optional(),
  description: z.string().trim().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  project: z.string().min(1).optional(),
  assignee: z.string().nullable().optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  createProjectSchema,
  updateProjectSchema,
  createTaskSchema,
  updateTaskSchema,
};