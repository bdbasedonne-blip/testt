const ReferralService = require('../services/referralService');

class ReferralController {
  // Obtenir le code de parrainage de l'utilisateur
  static async getReferralCode(req, res, next) {
    try {
      const userId = req.user.id;
      
      const referralCode = await ReferralService.getUserReferralCode(userId);

      res.json({
        success: true,
        data: {
          referral_code: referralCode,
          referral_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/register?ref=${referralCode}`
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Valider un code de parrainage
  static async validateReferralCode(req, res, next) {
    try {
      const { code } = req.params;

      const referrer = await ReferralService.validateReferralCode(code);

      if (!referrer) {
        return res.status(404).json({
          success: false,
          message: 'Code de parrainage invalide'
        });
      }

      res.json({
        success: true,
        data: {
          valid: true,
          referrer: {
            name: `${referrer.first_name} ${referrer.last_name}`,
            referral_code: referrer.referral_code
          }
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir les statistiques de parrainage de l'utilisateur
  static async getReferralStats(req, res, next) {
    try {
      const userId = req.user.id;
      
      const stats = await ReferralService.getReferralStats(userId);

      res.json({
        success: true,
        data: {
          stats,
          bonus_per_referral: parseInt(process.env.REFERRAL_BONUS_POINTS) || 1000
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir la liste des utilisateurs parrainés
  static async getReferredUsers(req, res, next) {
    try {
      const userId = req.user.id;
      const { page, limit } = req.pagination;
      const offset = (page - 1) * limit;

      const referrals = await ReferralService.getReferredUsers(userId, limit, offset);

      res.json({
        success: true,
        data: {
          ...referrals,
          pagination: {
            page,
            limit,
            total: referrals.total,
            totalPages: Math.ceil(referrals.total / limit),
            hasNext: page < Math.ceil(referrals.total / limit),
            hasPrev: page > 1
          }
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir le tableau de bord de parrainage complet
  static async getReferralDashboard(req, res, next) {
    try {
      const userId = req.user.id;
      
      // Récupérer toutes les données en parallèle
      const [stats, recentReferrals, referralCode] = await Promise.all([
        ReferralService.getReferralStats(userId),
        ReferralService.getReferredUsers(userId, 5, 0), // 5 derniers parrainages
        ReferralService.getUserReferralCode(userId)
      ]);

      res.json({
        success: true,
        data: {
          referral_code: referralCode,
          referral_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/register?ref=${referralCode}`,
          stats,
          recent_referrals: recentReferrals.referrals,
          bonus_per_referral: parseInt(process.env.REFERRAL_BONUS_POINTS) || 1000
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir les statistiques globales de parrainage (admin)
  static async getGlobalReferralStats(req, res, next) {
    try {
      const pool = require('../config/database');

      const statsQuery = `
        SELECT 
          COUNT(*) as total_referrals,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_referrals,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_referrals,
          SUM(CASE WHEN status = 'completed' THEN bonus_points ELSE 0 END) as total_bonus_points_awarded,
          COUNT(DISTINCT referrer_id) as active_referrers
        FROM referrals
      `;

      const result = await pool.query(statsQuery);

      // Top referrers
      const topReferrersQuery = `
        SELECT 
          u.first_name, u.last_name, u.email,
          COUNT(r.id) as total_referrals,
          COUNT(CASE WHEN r.status = 'completed' THEN 1 END) as completed_referrals,
          SUM(CASE WHEN r.status = 'completed' THEN r.bonus_points ELSE 0 END) as total_bonus_earned
        FROM users u
        JOIN referrals r ON u.id = r.referrer_id
        GROUP BY u.id, u.first_name, u.last_name, u.email
        ORDER BY completed_referrals DESC, total_bonus_earned DESC
        LIMIT 10
      `;

      const topReferrersResult = await pool.query(topReferrersQuery);

      // Statistiques par mois
      const monthlyStatsQuery = `
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          COUNT(*) as referrals_created,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as referrals_completed
        FROM referrals
        WHERE created_at >= NOW() - INTERVAL '12 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month DESC
      `;

      const monthlyStatsResult = await pool.query(monthlyStatsQuery);

      res.json({
        success: true,
        data: {
          global_stats: result.rows[0],
          top_referrers: topReferrersResult.rows,
          monthly_stats: monthlyStatsResult.rows
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Forcer la completion d'un parrainage (admin)
  static async forceCompleteReferral(req, res, next) {
    try {
      const { referral_id } = req.params;
      const pool = require('../config/database');

      // Vérifier que le parrainage existe et est en attente
      const referralQuery = `
        SELECT r.*, u.first_name, u.last_name 
        FROM referrals r
        JOIN users u ON r.referred_id = u.id
        WHERE r.id = $1 AND r.status = 'pending'
      `;
      const referralResult = await pool.query(referralQuery, [referral_id]);

      if (referralResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Parrainage non trouvé ou déjà complété'
        });
      }

      const referral = referralResult.rows[0];

      // Forcer la completion
      const result = await ReferralService.completeReferral(referral.referred_id, null);

      res.json({
        success: true,
        message: 'Parrainage complété avec succès',
        data: result
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = ReferralController;