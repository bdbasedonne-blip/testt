// Middleware de gestion d'erreurs global
const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);

  // Erreur de validation Joi
  if (err.isJoi) {
    return res.status(400).json({
      success: false,
      message: 'Données invalides',
      errors: err.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }))
    });
  }

  // Erreur de base de données PostgreSQL
  if (err.code) {
    switch (err.code) {
      case '23505': // Violation de contrainte unique
        return res.status(409).json({
          success: false,
          message: 'Cette valeur existe déjà',
          error: 'DUPLICATE_ENTRY'
        });
      
      case '23503': // Violation de contrainte de clé étrangère
        return res.status(400).json({
          success: false,
          message: 'Référence invalide',
          error: 'FOREIGN_KEY_VIOLATION'
        });
      
      case '23502': // Violation de contrainte NOT NULL
        return res.status(400).json({
          success: false,
          message: 'Champ requis manquant',
          error: 'NOT_NULL_VIOLATION'
        });
      
      case '22P02': // Erreur de format de données
        return res.status(400).json({
          success: false,
          message: 'Format de données invalide',
          error: 'INVALID_DATA_FORMAT'
        });
    }
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token invalide',
      error: 'INVALID_TOKEN'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token expiré',
      error: 'EXPIRED_TOKEN'
    });
  }

  // Erreur de fichier trop volumineux (multer)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'Fichier trop volumineux',
      error: 'FILE_TOO_LARGE'
    });
  }

  // Erreur personnalisée avec status
  if (err.status || err.statusCode) {
    return res.status(err.status || err.statusCode).json({
      success: false,
      message: err.message || 'Erreur du serveur',
      error: err.code || 'CUSTOM_ERROR'
    });
  }

  // Erreur par défaut
  return res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' 
      ? 'Erreur interne du serveur' 
      : err.message,
    error: 'INTERNAL_SERVER_ERROR'
  });
};

// Middleware pour gérer les routes non trouvées
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} non trouvée`,
    error: 'NOT_FOUND'
  });
};

module.exports = {
  errorHandler,
  notFoundHandler
};