const mongoose = require('mongoose');

const TODO_STATUSES = ['pending', 'in-progress', 'completed'];

const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Todo title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: TODO_STATUSES,
        message: `Status must be one of: ${TODO_STATUSES.join(', ')}`,
      },
      default: 'pending',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

todoSchema.index({ user: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Todo', todoSchema);
module.exports.TODO_STATUSES = TODO_STATUSES;
