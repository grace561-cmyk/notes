const Note = require('../models/Note');

// @desc    Get all notes belonging to the logged-in user (supports ?pinned=true, ?tag=work)
// @route   GET /api/notes
const getNotes = async (req, res) => {
  try {
    const filter = { owner: req.user._id };

    if (req.query.pinned !== undefined) {
      filter.pinned = req.query.pinned === 'true';
    }
    if (req.query.tag) {
      filter.tags = req.query.tag;
    }

    const notes = await Note.find(filter).sort({ pinned: -1, createdAt: -1 });
    res.status(200).json({ success: true, count: notes.length, data: notes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get a single note (must belong to the logged-in user)
// @route   GET /api/notes/:id
const getNoteById = async (req, res) => {
  try {
    const note = await Note.findOne({ _id: req.params.id, owner: req.user._id });

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, data: note });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid note ID' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new note for the logged-in user
// @route   POST /api/notes
const createNote = async (req, res) => {
  try {
    const { title, content, tags, pinned } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: 'Title is required' });
    }

    const note = await Note.create({
      title,
      content,
      tags,
      pinned,
      owner: req.user._id,
    });

    res.status(201).json({ success: true, data: note });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a note (must belong to the logged-in user)
// @route   PUT /api/notes/:id
const updateNote = async (req, res) => {
  try {
    const note = await Note.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, data: note });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid note ID' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a note (must belong to the logged-in user)
// @route   DELETE /api/notes/:id
const deleteNote = async (req, res) => {
  try {
    const note = await Note.findOneAndDelete({ _id: req.params.id, owner: req.user._id });

    if (!note) {
      return res.status(404).json({ success: false, message: 'Note not found' });
    }

    res.status(200).json({ success: true, message: 'Note deleted', data: note });
  } catch (error) {
    if (error.kind === 'ObjectId') {
      return res.status(400).json({ success: false, message: 'Invalid note ID' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
};
