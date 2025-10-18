const pool = require('../config/database');
const pointsService = require('./pointsService');

class ReferralService {
  // Créer un parrainage lors de l'inscription
  static async createReferral(referrerCode, newUserId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Trouver l'utilisateur qui a le code de parrainage
      const referrerQuery = `
        SELECT id, referral_code 
        FROM users 
        WHERE referral_code = $1 AND is_active = true
      `;
      const referrerResult = await client.query(referrerQuery, [referrerCode]);

      if (referrerResult.rows.length === 0) {
        throw new Error('Code de parrainage invalide');
      }

      const referrer = referrerResult.rows[0];

      // Vérifier que l'utilisateur ne se parraine pas lui-même
      if (referrer.id === newUserId) {
        throw new Error('Impossible de se parrainer soi-même');
      }

      // Créer l'enregistrement de parrainage
      const referralQuery = `
        INSERT INTO referrals (referrer_id, referred_id, referral_code, bonus_points, status)
        VALUES ($1, $2, $3, $4, 'pending')
        RETURNING *
      `;
      const bonusPoints = parseInt(process.env.REFERRAL_BONUS_POINTS) || 1000;
      const referralResult = await client.query(referralQuery, [
        referrer.id,
        newUserId,
        referrerCode,
        bonusPoints
      ]);

      // Mettre à jour l'utilisateur parrainé avec la référence
      const updateUserQuery = `
        UPDATE users 
        SET referred_by = $1 
        WHERE id = $2
      `;
      await client.query(updateUserQuery, [referrer.id, newUserId]);

      await client.query('COMMIT');
      return referralResult.rows[0];

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Compléter un parrainage (appelé lors de la première commande)
  static async completeReferral(userId, orderId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Trouver le parrainage en attente pour cet utilisateur
      const referralQuery = `
        SELECT r.*, u.first_name, u.last_name 
        FROM referrals r
        JOIN users u ON r.referrer_id = u.id
        WHERE r.referred_id = $1 AND r.status = 'pending'
      `;
      const referralResult = await client.query(referralQuery, [userId]);

      if (referralResult.rows.length === 0) {
        return null; // Pas de parrainage à compléter
      }

      const referral = referralResult.rows[0];

      // Marquer le parrainage comme complété
      const updateReferralQuery = `
        UPDATE referrals 
        SET status = 'completed', completed_at = NOW()
        WHERE id = $1
        RETURNING *
      `;
      await client.query(updateReferralQuery, [referral.id]);

      // Attribuer les points de parrainage au parrain
      await pointsService.addPoints(
        referral.referrer_id,
        referral.bonus_points,
        'referral_bonus',
        `Bonus de parrainage pour ${referral.first_name} ${referral.last_name}`,
        null,
        referral.id,
        client
      );

      // Optionnel: Attribuer aussi des points au parrainé
      const welcomeBonus = Math.floor(referral.bonus_points * 0.5); // 50% du bonus du parrain
      await pointsService.addPoints(
        userId,
        welcomeBonus,
        'referral_bonus',
        'Bonus de bienvenue pour parrainage',
        orderId,
        referral.id,
        client
      );

      await client.query('COMMIT');
      
      return {
        referral,
        referrerBonus: referral.bonus_points,
        referredBonus: welcomeBonus
      };

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Obtenir les statistiques de parrainage d'un utilisateur
  static async getReferralStats(userId) {
    const query = `
      SELECT 
        COUNT(*) as total_referrals,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_referrals,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_referrals,
        COALESCE(SUM(CASE WHEN status = 'completed' THEN bonus_points ELSE 0 END), 0) as total_bonus_points
      FROM referrals 
      WHERE referrer_id = $1
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }

  // Obtenir la liste des utilisateurs parrainés
  static async getReferredUsers(userId, limit = 20, offset = 0) {
    const query = `
      SELECT 
        r.id as referral_id,
        r.status,
        r.bonus_points,
        r.created_at as referral_date,
        r.completed_at,
        u.first_name,
        u.last_name,
        u.email,
        u.created_at as user_created_at
      FROM referrals r
      JOIN users u ON r.referred_id = u.id
      WHERE r.referrer_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [userId, limit, offset]);
    
    // Compter le total pour la pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM referrals 
      WHERE referrer_id = $1
    `;
    const countResult = await pool.query(countQuery, [userId]);
    
    return {
      referrals: result.rows,
      total: parseInt(countResult.rows[0].total),
      limit,
      offset
    };
  }

  // Vérifier si un code de parrainage existe
  static async validateReferralCode(code) {
    const query = `
      SELECT id, referral_code, first_name, last_name
      FROM users 
      WHERE referral_code = $1 AND is_active = true
    `;
    
    const result = await pool.query(query, [code]);
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  // Obtenir le code de parrainage d'un utilisateur
  static async getUserReferralCode(userId) {
    const query = `
      SELECT referral_code
      FROM users 
      WHERE id = $1
    `;
    
    const result = await pool.query(query, [userId]);
    return result.rows.length > 0 ? result.rows[0].referral_code : null;
  }
}

module.exports = ReferralService;