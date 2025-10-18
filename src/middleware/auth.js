const AuthUtils = require('../utils/auth');
const pool = require('../config/database');

// Middleware d'authentification pour les utilisateurs
const authenticateUser = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token d\'accès requis' 
      });
    }

    const decoded = AuthUtils.verifyToken(token);
    
    // Vérifier que l'utilisateur existe et est actif
    const userQuery = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
    const userResult = await pool.query(userQuery, [decoded.userId]);
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Utilisateur non trouvé ou inactif' 
      });
    }

    req.user = userResult.rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalide' 
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token expiré' 
      });
    }
    
    console.error('Auth middleware error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Erreur d\'authentification' 
    });
  }
};

// Middleware d'authentification pour les admins
const authenticateAdmin = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token d\'accès requis' 
      });
    }

    const decoded = AuthUtils.verifyToken(token);
    
    // Vérifier que l'admin existe et est actif
    const adminQuery = 'SELECT * FROM admin_users WHERE id = $1 AND is_active = true';
    const adminResult = await pool.query(adminQuery, [decoded.adminId]);
    
    if (adminResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Administrateur non trouvé ou inactif' 
      });
    }

    req.admin = adminResult.rows[0];
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalide' 
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        message: 'Token expiré' 
      });
    }
    
    console.error('Admin auth middleware error:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Erreur d\'authentification admin' 
    });
  }
};

// Middleware pour vérifier le rôle super admin
const requireSuperAdmin = (req, res, next) => {
  if (req.admin.role !== 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Accès réservé aux super administrateurs'
    });
  }
  next();
};

// Middleware optionnel pour récupérer l'utilisateur s'il est connecté
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (token) {
      const decoded = AuthUtils.verifyToken(token);
      const userQuery = 'SELECT * FROM users WHERE id = $1 AND is_active = true';
      const userResult = await pool.query(userQuery, [decoded.userId]);
      
      if (userResult.rows.length > 0) {
        req.user = userResult.rows[0];
      }
    }
    
    next();
  } catch (error) {
    // En cas d'erreur, on continue sans utilisateur
    next();
  }
};

module.exports = {
  authenticateUser,
  authenticateAdmin,
  requireSuperAdmin,
  optionalAuth
};