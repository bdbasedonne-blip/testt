const Joi = require('joi');

// Schémas de validation
const schemas = {
  // Validation pour l'inscription utilisateur
  userRegistration: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Format d\'email invalide',
      'any.required': 'L\'email est requis'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Le mot de passe doit contenir au moins 6 caractères',
      'any.required': 'Le mot de passe est requis'
    }),
    first_name: Joi.string().min(2).max(50).required().messages({
      'string.min': 'Le prénom doit contenir au moins 2 caractères',
      'string.max': 'Le prénom ne peut pas dépasser 50 caractères',
      'any.required': 'Le prénom est requis'
    }),
    last_name: Joi.string().min(2).max(50).required().messages({
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 50 caractères',
      'any.required': 'Le nom est requis'
    }),
    phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).optional().messages({
      'string.pattern.base': 'Format de téléphone invalide'
    }),
    address: Joi.string().max(255).optional(),
    date_of_birth: Joi.date().max('now').optional().messages({
      'date.max': 'La date de naissance ne peut pas être dans le futur'
    }),
    referral_code: Joi.string().optional()
  }),

  // Validation pour la connexion
  userLogin: Joi.object({
    email: Joi.string().email().required().messages({
      'string.email': 'Format d\'email invalide',
      'any.required': 'L\'email est requis'
    }),
    password: Joi.string().required().messages({
      'any.required': 'Le mot de passe est requis'
    })
  }),

  // Validation pour la création de produit
  productCreation: Joi.object({
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Le nom du produit doit contenir au moins 2 caractères',
      'string.max': 'Le nom du produit ne peut pas dépasser 100 caractères',
      'any.required': 'Le nom du produit est requis'
    }),
    description: Joi.string().max(500).optional(),
    price: Joi.number().integer().min(0).required().messages({
      'number.min': 'Le prix doit être positif',
      'any.required': 'Le prix est requis'
    }),
    stock: Joi.number().integer().min(0).default(0),
    category_id: Joi.string().uuid().required().messages({
      'string.uuid': 'ID de catégorie invalide',
      'any.required': 'La catégorie est requise'
    }),
    image: Joi.string().uri().optional()
  }),

  // Validation pour la création de commande
  orderCreation: Joi.object({
    items: Joi.array().items(
      Joi.object({
        product_id: Joi.string().uuid().optional(),
        pack_id: Joi.string().uuid().optional(),
        quantity: Joi.number().integer().min(1).required()
      }).xor('product_id', 'pack_id')
    ).min(1).required().messages({
      'array.min': 'Au moins un article est requis'
    }),
    customer_name: Joi.string().min(2).max(100).required(),
    customer_phone: Joi.string().pattern(/^[0-9+\-\s()]+$/).required(),
    customer_email: Joi.string().email().optional(),
    customer_address: Joi.string().min(10).max(255).required(),
    payment_method: Joi.string().valid('cash', 'orange_money', 'points').required(),
    points_used: Joi.number().integer().min(0).default(0),
    notes: Joi.string().max(500).optional()
  }),

  // Validation pour la création de catégorie
  categoryCreation: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(500).optional(),
    image: Joi.string().uri().optional()
  }),

  // Validation pour la création de pack
  packCreation: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(500).optional(),
    price: Joi.number().integer().min(0).required(),
    image: Joi.string().uri().optional(),
    items: Joi.array().items(
      Joi.object({
        product_id: Joi.string().uuid().required(),
        quantity: Joi.number().integer().min(1).required()
      })
    ).min(1).required()
  })
};

// Middleware de validation générique
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { 
      abortEarly: false,
      stripUnknown: true 
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      return res.status(400).json({
        success: false,
        message: 'Données de validation invalides',
        errors
      });
    }

    req.validatedData = value;
    next();
  };
};

// Middleware pour valider les paramètres UUID
const validateUUID = (paramName) => {
  return (req, res, next) => {
    const uuidSchema = Joi.string().uuid().required();
    const { error } = uuidSchema.validate(req.params[paramName]);

    if (error) {
      return res.status(400).json({
        success: false,
        message: `Paramètre ${paramName} invalide`
      });
    }

    next();
  };
};

// Middleware pour valider les query parameters de pagination
const validatePagination = (req, res, next) => {
  const paginationSchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sort: Joi.string().valid('created_at', 'updated_at', 'name', 'price').default('created_at'),
    order: Joi.string().valid('asc', 'desc').default('desc')
  });

  const { error, value } = paginationSchema.validate(req.query, { stripUnknown: true });

  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Paramètres de pagination invalides'
    });
  }

  req.pagination = value;
  next();
};

module.exports = {
  validate,
  validateUUID,
  validatePagination,
  schemas
};