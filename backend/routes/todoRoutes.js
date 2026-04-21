const express = require('express');
const router = express.Router();
const Todo = require('../models/Todo');
const upload = require('../middleware/upload');
const path = require('path');
const fs = require('fs');

// POST /api/todo - Create TODO with File Upload
router.post('/', upload, async (req, res) => {
  try {
    const { title, description } = req.body;
    const file = req.file ? `/uploads/${req.file.filename}` : null;

    const newTodo = new Todo({
      title,
      description,
      file,
      status: 'Pending'
    });

    const savedTodo = await newTodo.save();
    res.status(201).json(savedTodo);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task', details: error.message });
  }
});

// GET /api/todo - Get All TODOs
router.get('/', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    res.status(200).json(todos);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks', details: error.message });
  }
});

// PUT /api/todo/:id - Update TODO
router.put('/:id', upload, async (req, res) => {
  try {
    const { title, description } = req.body;
    const updateData = { title, description };

    if (req.file) {
       updateData.file = `/uploads/${req.file.filename}`;
       const oldTodo = await Todo.findById(req.params.id);
       if (oldTodo && oldTodo.file) {
           const oldFile = path.join(__dirname, '..', oldTodo.file);
           if (fs.existsSync(oldFile)) {
               fs.unlinkSync(oldFile);
           }
       }
    }

    const updatedTodo = await Todo.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.status(200).json(updatedTodo);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task', details: error.message });
  }
});

// DELETE /api/todo/:id - Delete TODO
router.delete('/:id', async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ error: 'Task not found' });

    // Delete associated file
    if (todo.file) {
      const filePath = path.join(__dirname, '..', todo.file);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Todo.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task', details: error.message });
  }
});

// PATCH /api/todo/:id - Mark Complete
router.patch('/:id', async (req, res) => {
  try {
    const { status } = req.body; // 'Completed' or 'Pending'
    const updatedTodo = await Todo.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.status(200).json(updatedTodo);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task status', details: error.message });
  }
});

module.exports = router;
