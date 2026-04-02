const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { uploadToCloudinary } = require('../utils/cloudinary');

// @desc    Get user profile
// @route   GET /api/users/:id
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('university').select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, university } = req.body;
    const updates = { name, phone };
    if (university) updates.university = university;

    let avatarUrl;
    if (req.file) {
      avatarUrl = await uploadToCloudinary(req.file.buffer, 'avatars');
      updates.avatar = avatarUrl;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update student preferences
// @route   PUT /api/users/preferences
exports.updatePreferences = async (req, res) => {
  try {
    const { budget, preferredDistance, roomPreferences, genderPreference, university, yearOfStudy, bio } = req.body;
    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      { budget, preferredDistance, roomPreferences, genderPreference, university, yearOfStudy, bio },
      { new: true, upsert: true }
    );
    res.json({ success: true, profile });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Toggle favorite listing
// @route   POST /api/users/favorites/:listingId
exports.toggleFavorite = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) return res.status(404).json({ success: false, message: 'Student profile not found' });

    const listingId = req.params.listingId;
    const isFav = profile.favorites.some(id => id.toString() === listingId);

    if (isFav) {
      profile.favorites = profile.favorites.filter(id => id.toString() !== listingId);
    } else {
      profile.favorites.push(listingId);
    }
    await profile.save();

    // Update listing favorite count
    const Listing = require('../models/Listing');
    await Listing.findByIdAndUpdate(listingId, { $inc: { favoriteCount: isFav ? -1 : 1 } });

    res.json({ success: true, isFavorite: !isFav, favorites: profile.favorites });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get student favorites
// @route   GET /api/users/favorites
exports.getFavorites = async (req, res) => {
  try {
    const profile = await StudentProfile.findOne({ user: req.user._id }).populate({
      path: 'favorites',
      populate: { path: 'owner', select: 'name avatar verificationStatus' }
    });
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found' });
    res.json({ success: true, favorites: profile.favorites });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
