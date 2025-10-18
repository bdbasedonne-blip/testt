const pool = require('../config/database');

class PointsService {
  // Ajouter des points à un utilisateur
  static async addPoints(userId, points, transactionType, description, orderId = null, referralId = null, client = null) {
    const dbClient = client || pool;
    
    try {
      // Ajouter la transaction de points
      const transactionQuery = `
        INSERT INTO points_transactions (user_id, transaction_type, points, description, order_id, referral_id)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;
      
      const transactionResult = await dbClient.query(transactionQuery, [
        userId, transactionType, points, description, orderId, referralId
      ]);

      // Mettre à jour le solde de points de l'utilisateur
      const updateBalanceQuery = `
        UPDATE users 
        SET points_balance = points_balance + $1
        WHERE id = $2
        RETURNING points_balance
      `;
      
      const balanceResult = await dbClient.query(updateBalanceQuery, [points, userId]);

      return {
        transaction: transactionResult.rows[0],
        newBalance: balanceResult.rows[0].points_balance
      };

    } catch (error) {
      throw error;
    }
  }

  // Déduire des points (pour les achats)
  static async deductPoints(userId, points, description, orderId = null, client = null) {
    const dbClient = client || pool;
    
    try {
      // Vérifier que l'utilisateur a suffisamment de points
      const balanceQuery = 'SELECT points_balance FROM users WHERE id = $1';
      const balanceResult = await dbClient.query(balanceQuery, [userId]);
      
      if (balanceResult.rows.length === 0) {
        throw new Error('Utilisateur non trouvé');
      }

      const currentBalance = balanceResult.rows[0].points_balance;
      
      if (currentBalance < points) {
        throw new Error('Solde de points insuffisant');
      }

      // Ajouter la transaction de déduction
      const transactionQuery = `
        INSERT INTO points_transactions (user_id, transaction_type, points, description, order_id)
        VALUES ($1, 'spent', $2, $3, $4)
        RETURNING *
      `;
      
      const transactionResult = await dbClient.query(transactionQuery, [
        userId, -points, description, orderId
      ]);

      // Mettre à jour le solde
      const updateBalanceQuery = `
        UPDATE users 
        SET points_balance = points_balance - $1
        WHERE id = $2
        RETURNING points_balance
      `;
      
      const balanceUpdateResult = await dbClient.query(updateBalanceQuery, [points, userId]);

      return {
        transaction: transactionResult.rows[0],
        newBalance: balanceUpdateResult.rows[0].points_balance
      };

    } catch (error) {
      throw error;
    }
  }

  // Calculer les points gagnés pour une commande
  static calculateOrderPoints(orderAmount) {
    const pointsPerFcfa = parseInt(process.env.POINTS_PER_FCFA) || 1;
    const minimumOrder = parseInt(process.env.MINIMUM_ORDER_FOR_POINTS) || 5000;
    
    // Pas de points si la commande est en dessous du minimum
    if (orderAmount < minimumOrder) {
      return 0;
    }
    
    return Math.floor(orderAmount * pointsPerFcfa);
  }

  // Attribuer des points pour une commande
  static async awardOrderPoints(userId, orderAmount, orderId, client = null) {
    const points = this.calculateOrderPoints(orderAmount);
    
    if (points > 0) {
      return await this.addPoints(
        userId,
        points,
        'order_bonus',
        `Points gagnés pour la commande #${orderId}`,
        orderId,
        null,
        client
      );
    }
    
    return null;
  }

  // Obtenir l'historique des points d'un utilisateur
  static async getPointsHistory(userId, limit = 20, offset = 0) {
    const query = `
      SELECT 
        pt.*,
        o.order_number
      FROM points_transactions pt
      LEFT JOIN orders o ON pt.order_id = o.id
      WHERE pt.user_id = $1
      ORDER BY pt.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [userId, limit, offset]);
    
    // Compter le total pour la pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM points_transactions 
      WHERE user_id = $1
    `;
    const countResult = await pool.query(countQuery, [userId]);
    
    return {
      transactions: result.rows,
      total: parseInt(countResult.rows[0].total),
      limit,
      offset
    };
  }

  // Obtenir le solde actuel de points d'un utilisateur
  static async getPointsBalance(userId) {
    const query = 'SELECT points_balance FROM users WHERE id = $1';
    const result = await pool.query(query, [userId]);
    
    return result.rows.length > 0 ? result.rows[0].points_balance : 0;
  }

  // Obtenir les statistiques de points d'un utilisateur
  static async getPointsStats(userId) {
    const query = `
      SELECT 
        u.points_balance as current_balance,
        COALESCE(SUM(CASE WHEN pt.transaction_type = 'earned' OR pt.transaction_type = 'order_bonus' OR pt.transaction_type = 'referral_bonus' THEN pt.points ELSE 0 END), 0) as total_earned,
        COALESCE(SUM(CASE WHEN pt.transaction_type = 'spent' THEN ABS(pt.points) ELSE 0 END), 0) as total_spent,
        COUNT(CASE WHEN pt.transaction_type = 'referral_bonus' THEN 1 END) as referral_bonuses
      FROM users u
      LEFT JOIN points_transactions pt ON u.id = pt.user_id
      WHERE u.id = $1
      GROUP BY u.id, u.points_balance
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows.length > 0 ? result.rows[0] : {
      current_balance: 0,
      total_earned: 0,
      total_spent: 0,
      referral_bonuses: 0
    };
  }

  // Convertir des points en valeur monétaire (pour les achats)
  static pointsToFcfa(points) {
    // 1 point = 1 FCFA par défaut
    return points;
  }

  // Convertir une valeur monétaire en points
  static fcfaToPoints(fcfa) {
    // 1 FCFA = 1 point par défaut
    return fcfa;
  }

  // Vérifier si l'utilisateur peut utiliser des points pour un achat
  static async canUsePoints(userId, pointsToUse) {
    const balance = await this.getPointsBalance(userId);
    return balance >= pointsToUse;
  }
}

module.exports = PointsService;