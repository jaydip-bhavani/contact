const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { body, validationResult } = require('express-validator');
const connectDB = require('./db');
const Contact = require('./models/Contact');

const app = express();

// ============================================
// MIDDLEWARE SETUP
// ============================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// ============================================
// DATABASE CONNECTION
// ============================================

connectDB();

// ============================================
// ROUTES
// ============================================

// Home route - Serve contact form
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Admin dashboard route
app.get('/admin', (req, res) => {
  res.sendFile(__dirname + '/public/admin.html');
});

// ============================================
// API ENDPOINTS
// ============================================

/**
 * POST /api/contacts
 * Submit a new contact form
 * Validates all fields before saving
 */
app.post('/api/contacts', [
  // Validation middleware
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  
  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email address'),
  
  body('phone')
    .trim()
    .matches(/^[\d\s\-\+\(\)]{7,}$/).withMessage('Please provide a valid phone number'),
  
  body('subject')
    .trim()
    .notEmpty().withMessage('Subject is required')
    .isLength({ min: 3 }).withMessage('Subject must be at least 3 characters'),
  
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 10 }).withMessage('Message must be at least 10 characters')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array() 
      });
    }

    // Extract validated data
    const { name, email, phone, subject, message } = req.body;

    // Create new contact document
    const contact = new Contact({
      name,
      email,
      phone,
      subject,
      message,
      status: 'new',
      createdAt: new Date()
    });

    // Save to database
    const savedContact = await contact.save();

    res.status(201).json({
      success: true,
      message: '✓ Thank you! Your message has been sent successfully.',
      contactId: savedContact._id,
      data: savedContact
    });

  } catch (error) {
    console.error('Error saving contact:', error);
    res.status(500).json({
      success: false,
      message: '✗ An error occurred. Please try again later.',
      error: error.message
    });
  }
});

/**
 * GET /api/contacts
 * Retrieve all submitted contacts
 * Returns sorted by newest first
 */
app.get('/api/contacts', async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: contacts.length,
      data: contacts
    });

  } catch (error) {
    console.error('Error retrieving contacts:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving contacts',
      error: error.message
    });
  }
});

/**
 * GET /api/contacts/:id
 * Retrieve a single contact by ID
 */
app.get('/api/contacts/:id', async (req, res) => {
  try {
    // Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid contact ID'
      });
    }

    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      data: contact
    });

  } catch (error) {
    console.error('Error retrieving contact:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving contact',
      error: error.message
    });
  }
});

/**
 * PUT /api/contacts/:id
 * Update contact status
 * Status can be: new, read, replied
 */
app.put('/api/contacts/:id', async (req, res) => {
  try {
    const { status } = req.body;

    // Validate status value
    if (!['new', 'read', 'replied'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be: new, read, or replied'
      });
    }

    // Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid contact ID'
      });
    }

    const contact = await Contact.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      message: 'Contact updated successfully',
      data: contact
    });

  } catch (error) {
    console.error('Error updating contact:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating contact',
      error: error.message
    });
  }
});

/**
 * DELETE /api/contacts/:id
 * Delete a contact permanently
 */
app.delete('/api/contacts/:id', async (req, res) => {
  try {
    // Validate MongoDB ID format
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid contact ID'
      });
    }

    const contact = await Contact.findByIdAndDelete(req.params.id);

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Contact not found'
      });
    }

    res.json({
      success: true,
      message: 'Contact deleted successfully',
      deletedId: req.params.id
    });

  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting contact',
      error: error.message
    });
  }
});

/**
 * GET /api/stats
 * Get statistics about submitted contacts
 */
app.get('/api/stats', async (req, res) => {
  try {
    const total = await Contact.countDocuments();
    const newCount = await Contact.countDocuments({ status: 'new' });
    const readCount = await Contact.countDocuments({ status: 'read' });
    const repliedCount = await Contact.countDocuments({ status: 'replied' });

    res.json({
      success: true,
      stats: {
        total,
        new: newCount,
        read: readCount,
        replied: repliedCount
      }
    });

  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting statistics',
      error: error.message
    });
  }
});

// ============================================
// ERROR HANDLING MIDDLEWARE
// ============================================

// 404 Not Found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
    method: req.method
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// ============================================
// SERVER STARTUP
// ============================================

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('✓ EXPRESS SERVER STARTED');
  console.log('='.repeat(60));
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ Contact form available at http://localhost:${PORT}`);
  console.log(`✓ Admin dashboard available at http://localhost:${PORT}/admin`);
  console.log('='.repeat(60) + '\n');
});

// Handle server errors
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`✗ Port ${PORT} is already in use!`);
    console.error('Try using a different port: PORT=5000 npm start');
  } else {
    console.error('Server error:', err);
  }
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n✓ SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('✓ Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\n✓ SIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('✓ Server closed');
    process.exit(0);
  });
});

module.exports = app;
