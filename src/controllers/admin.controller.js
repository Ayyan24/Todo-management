const User = require('../models/user.model');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAllUsers = asyncHandler(async (req, res) => {
  const { role, isActive, isVerified, search, page = 1, limit = 20 } =
    req.validatedQuery || req.query;

  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (isVerified !== undefined) filter.isVerified = isVerified;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, 'Users fetched successfully', {
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    })
  );
});

const activateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.isActive) {
    return res.status(200).json(new ApiResponse(200, 'User is already active', { user }));
  }

  user.isActive = true;
  await user.save();

  return res.status(200).json(new ApiResponse(200, 'User activated successfully', { user }));
});

const deactivateUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own account');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (!user.isActive) {
    return res.status(200).json(new ApiResponse(200, 'User is already deactivated', { user }));
  }

  user.isActive = false;
  user.refreshTokenHash = undefined;
  await user.save();

  return res.status(200).json(new ApiResponse(200, 'User deactivated successfully', { user }));
});

module.exports = {
  getAllUsers,
  activateUser,
  deactivateUser,
};
