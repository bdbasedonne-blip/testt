const pool = require('../config/database');
const AuthUtils = require('../utils/auth');
const ReferralService = require('../services/referralService');

class AuthController {
  // Inscription utilisateur
  static async register(req, res, next) {
    try {
      const { email, password, first_name, last_name, phone, address, date_of_birth, referral_code } = req.validatedData;

      // Vérifier si l'email existe déjà
      const existingUserQuery = 'SELECT id FROM users WHERE email = $1';
      const existingUser = await pool.query(existingUserQuery, [email]);

      if (existingUser.rows.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'Un compte avec cet email existe déjà'
        });
      }

      // Valider le code de parrainage si fourni
      let referrerInfo = null;
      if (referral_code) {
        referrerInfo = await ReferralService.validateReferralCode(referral_code);
        if (!referrerInfo) {
          return res.status(400).json({
            success: false,
            message: 'Code de parrainage invalide'
          });
        }
      }

      // Hasher le mot de passe
      const hashedPassword = await AuthUtils.hashPassword(password);

      // Créer l'utilisateur
      const insertUserQuery = `
        INSERT INTO users (email, password_hash, first_name, last_name, phone, address, date_of_birth)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id, email, first_name, last_name, referral_code, points_balance, created_at
      `;

      const userResult = await pool.query(insertUserQuery, [
        email, hashedPassword, first_name, last_name, phone, address, date_of_birth
      ]);

      const user = userResult.rows[0];

      // Créer le parrainage si un code a été fourni
      if (referral_code && referrerInfo) {
        try {
          await ReferralService.createReferral(referral_code, user.id);
        } catch (referralError) {
          console.error('Erreur lors de la création du parrainage:', referralError);
          // On continue même si le parrainage échoue
        }
      }

      // Générer le token JWT
      const token = AuthUtils.generateToken({ userId: user.id });

      res.status(201).json({
        success: true,
        message: 'Compte créé avec succès',
        data: {
          user: {
            id: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            referral_code: user.referral_code,
            points_balance: user.points_balance
          },
          token,
          referrer: referrerInfo ? {
            name: `${referrerInfo.first_name} ${referrerInfo.last_name}`
          } : null
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Connexion utilisateur
  static async login(req, res, next) {
    try {
      const { email, password } = req.validatedData;

      // Trouver l'utilisateur
      const userQuery = `
        SELECT id, email, password_hash, first_name, last_name, referral_code, 
               points_balance, is_active, email_verified
        FROM users 
        WHERE email = $1
      `;
      const userResult = await pool.query(userQuery, [email]);

      if (userResult.rows.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Email ou mot de passe incorrect'
        });
      }

      const user = userResult.rows[0];

      // Vérifier si le compte est actif
      if (!user.is_active) {
        return res.status(401).json({
          success: false,
          message: 'Compte désactivé'
        });
      }

      // Vérifier le mot de passe
      const isPasswordValid = await AuthUtils.comparePassword(password, user.password_hash);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Email ou mot de passe incorrect'
        });
      }

      // Générer le token JWT
      const token = AuthUtils.generateToken({ userId: user.id });

      res.json({
        success: true,
        message: 'Connexion réussie',
        data: {
          user: {
            id: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            referral_code: user.referral_code,
            points_balance: user.points_balance,
            email_verified: user.email_verified
          },
          token
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Connexion admin
  static async adminLogin(req, res, next) {
    try {
      const { email, password } = req.validatedData;

      // Trouver l'admin
      const adminQuery = `
        SELECT id, email, password_hash, name, role, is_active
        FROM admin_users 
        WHERE email = $1
      `;
      const adminResult = await pool.query(adminQuery, [email]);

      if (adminResult.rows.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Email ou mot de passe incorrect'
        });
      }

      const admin = adminResult.rows[0];

      // Vérifier si le compte est actif
      if (!admin.is_active) {
        return res.status(401).json({
          success: false,
          message: 'Compte administrateur désactivé'
        });
      }

      // Vérifier le mot de passe
      const isPasswordValid = await AuthUtils.comparePassword(password, admin.password_hash);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Email ou mot de passe incorrect'
        });
      }

      // Générer le token JWT
      const token = AuthUtils.generateToken({ adminId: admin.id });

      res.json({
        success: true,
        message: 'Connexion admin réussie',
        data: {
          admin: {
            id: admin.id,
            email: admin.email,
            name: admin.name,
            role: admin.role
          },
          token
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir le profil utilisateur
  static async getProfile(req, res, next) {
    try {
      const userId = req.user.id;

      const userQuery = `
        SELECT id, email, first_name, last_name, phone, address, date_of_birth,
               referral_code, points_balance, total_spent, email_verified, created_at
        FROM users 
        WHERE id = $1
      `;
      const userResult = await pool.query(userQuery, [userId]);

      if (userResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Utilisateur non trouvé'
        });
      }

      res.json({
        success: true,
        data: {
          user: userResult.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Mettre à jour le profil utilisateur
  static async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const { first_name, last_name, phone, address, date_of_birth } = req.body;

      const updateQuery = `
        UPDATE users 
        SET first_name = COALESCE($1, first_name),
            last_name = COALESCE($2, last_name),
            phone = COALESCE($3, phone),
            address = COALESCE($4, address),
            date_of_birth = COALESCE($5, date_of_birth),
            updated_at = NOW()
        WHERE id = $6
        RETURNING id, email, first_name, last_name, phone, address, date_of_birth,
                  referral_code, points_balance, updated_at
      `;

      const result = await pool.query(updateQuery, [
        first_name, last_name, phone, address, date_of_birth, userId
      ]);

      res.json({
        success: true,
        message: 'Profil mis à jour avec succès',
        data: {
          user: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Changer le mot de passe
  static async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { current_password, new_password } = req.body;

      // Récupérer le mot de passe actuel
      const userQuery = 'SELECT password_hash FROM users WHERE id = $1';
      const userResult = await pool.query(userQuery, [userId]);

      if (userResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Utilisateur non trouvé'
        });
      }

      // Vérifier le mot de passe actuel
      const isCurrentPasswordValid = await AuthUtils.comparePassword(
        current_password, 
        userResult.rows[0].password_hash
      );

      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Mot de passe actuel incorrect'
        });
      }

      // Hasher le nouveau mot de passe
      const newHashedPassword = await AuthUtils.hashPassword(new_password);

      // Mettre à jour le mot de passe
      const updateQuery = `
        UPDATE users 
        SET password_hash = $1, updated_at = NOW()
        WHERE id = $2
      `;
      await pool.query(updateQuery, [newHashedPassword, userId]);

      res.json({
        success: true,
        message: 'Mot de passe changé avec succès'
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;