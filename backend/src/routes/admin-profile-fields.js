const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply authentication and admin authorization to all routes
router.use(authenticateToken);
router.use(authorizeRoles('ADMIN'));

// @route   GET /api/admin/profile-fields
// @desc    Get all profile field templates
// @access  Admin only
router.get('/', [
  query('category').optional().isString().withMessage('Category must be a string'),
  query('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  query('fieldType').optional().isString().withMessage('fieldType must be a string')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { category, isActive, fieldType, page = 1, limit = 50 } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      ...(category && { category }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
      ...(fieldType && { fieldType })
    };

    const [fields, total] = await Promise.all([
      prisma.profileFieldTemplate.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: [
          { category: 'asc' },
          { sortOrder: 'asc' },
          { label: 'asc' }
        ],
        include: {
          createdBy: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          _count: {
            select: {
              profileFieldValues: true,
              applicationFieldValues: true
            }
          }
        }
      }),
      prisma.profileFieldTemplate.count({ where })
    ]);

    res.json({
      success: true,
      fields,
      pagination: {
        total,
        pages: Math.ceil(total / limit),
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Get profile fields error:', error);
    res.status(500).json({
      error: 'Failed to get profile fields',
      details: error.message
    });
  }
});

// @route   POST /api/admin/profile-fields
// @desc    Create new profile field template
// @access  Admin only
router.post('/', [
  body('name').trim().notEmpty().withMessage('Field name is required')
    .matches(/^[a-zA-Z][a-zA-Z0-9_]*$/).withMessage('Field name must start with letter and contain only letters, numbers, underscores'),
  body('label').trim().notEmpty().withMessage('Field label is required'),
  body('fieldType').isIn([
    'TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'DATETIME', 'JSON_ARRAY', 
    'JSON_OBJECT', 'BOOLEAN', 'SELECT', 'MULTI_SELECT', 'FILE', 'EMAIL', 'PHONE', 'URL'
  ]).withMessage('Invalid field type'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('sortOrder').optional().isInt().withMessage('sortOrder must be integer'),
  body('validationRules').optional().isObject().withMessage('validationRules must be object'),
  body('description').optional().isString().withMessage('description must be string'),
  body('placeholder').optional().isString().withMessage('placeholder must be string'),
  body('helpText').optional().isString().withMessage('helpText must be string'),
  body('applicableRoles').optional().isArray().withMessage('applicableRoles must be array'),
  body('applicableCourses').optional().isArray().withMessage('applicableCourses must be array'),
  body('applicableCountries').optional().isArray().withMessage('applicableCountries must be array')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const {
      name,
      label,
      fieldType,
      category,
      isRequired = false,
      sortOrder = 0,
      validationRules,
      description,
      placeholder,
      helpText,
      applicableRoles,
      applicableCourses,
      applicableCountries
    } = req.body;

    // Check if field name already exists
    const existingField = await prisma.profileFieldTemplate.findUnique({
      where: { name }
    });

    if (existingField) {
      return res.status(409).json({
        error: 'Field already exists',
        message: `A field with name '${name}' already exists`
      });
    }

    const field = await prisma.profileFieldTemplate.create({
      data: {
        name,
        label,
        fieldType,
        category,
        isRequired,
        sortOrder,
        validationRules,
        description,
        placeholder,
        helpText,
        applicableRoles,
        applicableCourses,
        applicableCountries,
        createdById: req.user.id
      },
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.status(201).json({
      success: true,
      message: 'Profile field created successfully',
      field
    });

  } catch (error) {
    console.error('Create profile field error:', error);
    res.status(500).json({
      error: 'Failed to create profile field',
      details: error.message
    });
  }
});

// @route   PUT /api/admin/profile-fields/:id
// @desc    Update profile field template
// @access  Admin only
router.put('/:id', [
  body('label').optional().trim().notEmpty().withMessage('Field label cannot be empty'),
  body('fieldType').optional().isIn([
    'TEXT', 'TEXTAREA', 'NUMBER', 'DATE', 'DATETIME', 'JSON_ARRAY', 
    'JSON_OBJECT', 'BOOLEAN', 'SELECT', 'MULTI_SELECT', 'FILE', 'EMAIL', 'PHONE', 'URL'
  ]).withMessage('Invalid field type'),
  body('category').optional().trim().notEmpty().withMessage('Category cannot be empty'),
  body('isRequired').optional().isBoolean().withMessage('isRequired must be boolean'),
  body('isActive').optional().isBoolean().withMessage('isActive must be boolean'),
  body('sortOrder').optional().isInt().withMessage('sortOrder must be integer'),
  body('validationRules').optional().isObject().withMessage('validationRules must be object'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array()
      });
    }

    const { id } = req.params;

    const existingField = await prisma.profileFieldTemplate.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            profileFieldValues: true,
            applicationFieldValues: true
          }
        }
      }
    });

    if (!existingField) {
      return res.status(404).json({
        error: 'Profile field not found'
      });
    }

    // If field has values and fieldType is changing, warn user
    const { fieldType } = req.body;
    if (fieldType && fieldType !== existingField.fieldType && 
        (existingField._count.profileFieldValues > 0 || existingField._count.applicationFieldValues > 0)) {
      return res.status(400).json({
        error: 'Cannot change field type',
        message: 'Field type cannot be changed when field has existing values. Consider creating a new field instead.'
      });
    }

    const updatedField = await prisma.profileFieldTemplate.update({
      where: { id },
      data: req.body,
      include: {
        createdBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Profile field updated successfully',
      field: updatedField
    });

  } catch (error) {
    console.error('Update profile field error:', error);
    res.status(500).json({
      error: 'Failed to update profile field',
      details: error.message
    });
  }
});

// @route   DELETE /api/admin/profile-fields/:id
// @desc    Delete profile field template (soft delete)
// @access  Admin only
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existingField = await prisma.profileFieldTemplate.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            profileFieldValues: true,
            applicationFieldValues: true
          }
        }
      }
    });

    if (!existingField) {
      return res.status(404).json({
        error: 'Profile field not found'
      });
    }

    // Soft delete if field has values
    if (existingField._count.profileFieldValues > 0 || existingField._count.applicationFieldValues > 0) {
      await prisma.profileFieldTemplate.update({
        where: { id },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: `Profile field deactivated (used by ${existingField._count.profileFieldValues + existingField._count.applicationFieldValues} entries)`,
        action: 'deactivated'
      });
    } else {
      // Hard delete if no values
      await prisma.profileFieldTemplate.delete({
        where: { id }
      });

      res.json({
        success: true,
        message: 'Profile field deleted successfully',
        action: 'deleted'
      });
    }

  } catch (error) {
    console.error('Delete profile field error:', error);
    res.status(500).json({
      error: 'Failed to delete profile field',
      details: error.message
    });
  }
});

// @route   GET /api/admin/profile-fields/categories
// @desc    Get all field categories
// @access  Admin only
router.get('/categories', async (req, res) => {
  try {
    const categories = await prisma.profileFieldTemplate.groupBy({
      by: ['category'],
      where: { isActive: true },
      _count: { category: true },
      orderBy: { category: 'asc' }
    });

    res.json({
      success: true,
      categories: categories.map(cat => ({
        name: cat.category,
        fieldCount: cat._count.category
      }))
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      error: 'Failed to get categories',
      details: error.message
    });
  }
});

// @route   POST /api/admin/profile-fields/discover-from-applications
// @desc    Auto-discover new fields from application data
// @access  Admin only
router.post('/discover-from-applications', async (req, res) => {
  try {
    const applications = await prisma.application.findMany({
      where: {
        OR: [
          { additionalInfo: { not: null } },
          { testScores: { not: null } }
        ]
      },
      select: {
        id: true,
        additionalInfo: true,
        testScores: true,
        course: true,
        country: true
      }
    });

    const discoveredFields = [];
    const existingFieldNames = new Set(
      (await prisma.profileFieldTemplate.findMany({ 
        select: { name: true } 
      })).map(f => f.name)
    );

    for (const app of applications) {
      // Discover fields from additionalInfo
      if (app.additionalInfo && typeof app.additionalInfo === 'object') {
        for (const [fieldName, value] of Object.entries(app.additionalInfo)) {
          if (!existingFieldNames.has(fieldName) && value !== null && value !== '') {
            const fieldType = inferFieldType(value);
            
            if (!discoveredFields.some(f => f.name === fieldName)) {
              discoveredFields.push({
                name: fieldName,
                label: formatFieldLabel(fieldName),
                fieldType,
                category: 'additional',
                discoveredFromApplication: true,
                firstSeenInApplicationId: app.id,
                applicableCourses: [app.course],
                applicableCountries: [app.country],
                createdById: req.user.id
              });
              
              existingFieldNames.add(fieldName);
            }
          }
        }
      }

      // Discover fields from testScores
      if (app.testScores && typeof app.testScores === 'object') {
        for (const [fieldName, value] of Object.entries(app.testScores)) {
          const normalizedName = `${fieldName}Score`;
          if (!existingFieldNames.has(normalizedName) && value !== null && value !== '') {
            if (!discoveredFields.some(f => f.name === normalizedName)) {
              discoveredFields.push({
                name: normalizedName,
                label: `${formatFieldLabel(fieldName)} Score`,
                fieldType: 'TEXT',
                category: 'tests',
                discoveredFromApplication: true,
                firstSeenInApplicationId: app.id,
                applicableCourses: [app.course],
                applicableCountries: [app.country],
                createdById: req.user.id
              });
              
              existingFieldNames.add(normalizedName);
            }
          }
        }
      }
    }

    // Create discovered fields
    let createdCount = 0;
    for (const fieldData of discoveredFields) {
      try {
        await prisma.profileFieldTemplate.create({
          data: fieldData
        });
        createdCount++;
      } catch (error) {
        console.log(`Failed to create field ${fieldData.name}:`, error.message);
      }
    }

    res.json({
      success: true,
      message: `Discovered and created ${createdCount} new profile fields`,
      discoveredFields: discoveredFields.slice(0, createdCount),
      totalDiscovered: discoveredFields.length,
      totalCreated: createdCount
    });

  } catch (error) {
    console.error('Discover fields error:', error);
    res.status(500).json({
      error: 'Failed to discover fields from applications',
      details: error.message
    });
  }
});

// Helper functions
function inferFieldType(value) {
  if (typeof value === 'boolean') return 'BOOLEAN';
  if (typeof value === 'number') return 'NUMBER';
  if (Array.isArray(value)) return 'JSON_ARRAY';
  if (typeof value === 'object') return 'JSON_OBJECT';
  if (typeof value === 'string') {
    // Check for email pattern
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'EMAIL';
    // Check for URL pattern
    if (/^https?:\/\/.+/.test(value)) return 'URL';
    // Check for phone pattern
    if (/^\+?[\d\s\-\(\)]{10,}$/.test(value)) return 'PHONE';
    // Check for date pattern
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return 'DATE';
    // Long text vs short text
    if (value.length > 100) return 'TEXTAREA';
    return 'TEXT';
  }
  return 'TEXT';
}

function formatFieldLabel(fieldName) {
  return fieldName
    .replace(/([A-Z])/g, ' $1') // Add space before uppercase
    .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
    .replace(/\b\w/g, str => str.toUpperCase()); // Capitalize each word
}

module.exports = router;
