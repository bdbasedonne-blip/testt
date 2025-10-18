const PointsService = require('../services/pointsService');

class PointsController {
  // Obtenir le solde de points de l'utilisateur
  static async getPointsBalance(req, res, next) {
    try {
      const userId = req.user.id;
      
      const balance = await PointsService.getPointsBalance(userId);
      const stats = await PointsService.getPointsStats(userId);

      res.json({
        success: true,
        data: {
          balance,
          stats
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir l'historique des points
  static async getPointsHistory(req, res, next) {
    try {
      const userId = req.user.id;
      const { page, limit } = req.pagination;
      const offset = (page - 1) * limit;

      const history = await PointsService.getPointsHistory(userId, limit, offset);

      res.json({
        success: true,
        data: {
          ...history,
          pagination: {
            page,
            limit,
            total: history.total,
            totalPages: Math.ceil(history.total / limit),
            hasNext: page < Math.ceil(history.total / limit),
            hasPrev: page > 1
          }
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Calculer les points pour un montant donné
  static async calculatePoints(req, res, next) {
    try {
      const { amount } = req.query;

      if (!amount || isNaN(amount)) {
        return res.status(400).json({
          success: false,
          message: 'Montant invalide'
        });
      }

      const points = PointsService.calculateOrderPoints(parseInt(amount));

      res.json({
        success: true,
        data: {
          amount: parseInt(amount),
          points,
          minimum_order: parseInt(process.env.MINIMUM_ORDER_FOR_POINTS) || 5000
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Convertir des points en FCFA
  static async convertPointsToFcfa(req, res, next) {
    try {
      const { points } = req.query;

      if (!points || isNaN(points)) {
        return res.status(400).json({
          success: false,
          message: 'Nombre de points invalide'
        });
      }

      const fcfa = PointsService.pointsToFcfa(parseInt(points));

      res.json({
        success: true,
        data: {
          points: parseInt(points),
          fcfa_value: fcfa
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Ajouter des points manuellement (admin)
  static async addPointsManually(req, res, next) {
    try {
      const { user_id, points, description } = req.body;

      if (!user_id || !points || points <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Données invalides'
        });
      }

      const result = await PointsService.addPoints(
        user_id,
        points,
        'earned',
        description || 'Points ajoutés manuellement par un administrateur'
      );

      res.json({
        success: true,
        message: 'Points ajoutés avec succès',
        data: {
          transaction: result.transaction,
          new_balance: result.newBalance
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir les statistiques globales des points (admin)
  static async getGlobalPointsStats(req, res, next) {
    try {
      const pool = require('../config/database');

      const statsQuery = `
        SELECT 
          SUM(CASE WHEN transaction_type IN ('earned', 'order_bonus', 'referral_bonus') THEN points ELSE 0 END) as total_points_awarded,
          SUM(CASE WHEN transaction_type = 'spent' THEN ABS(points) ELSE 0 END) as total_points_spent,
          COUNT(DISTINCT user_id) as active_users_with_points,
          AVG(points_balance) as average_balance
        FROM points_transactions pt
        JOIN users u ON pt.user_id = u.id
        WHERE u.is_active = true
      `;

      const result = await pool.query(statsQuery);

      // Statistiques par type de transaction
      const typeStatsQuery = `
        SELECT 
          transaction_type,
          COUNT(*) as transaction_count,
          SUM(ABS(points)) as total_points
        FROM points_transactions
        GROUP BY transaction_type
        ORDER BY total_points DESC
      `;

      const typeStatsResult = await pool.query(typeStatsQuery);

      res.json({
        success: true,
        data: {
          global_stats: result.rows[0],
          transaction_types: typeStatsResult.rows
        }
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = PointsController;