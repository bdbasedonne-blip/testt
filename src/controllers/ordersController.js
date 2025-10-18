const pool = require('../config/database');
const PointsService = require('../services/pointsService');
const ReferralService = require('../services/referralService');

class OrdersController {
  // Créer une commande
  static async createOrder(req, res, next) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const { items, customer_name, customer_phone, customer_email, customer_address, payment_method, points_used, notes } = req.validatedData;
      const userId = req.user?.id;

      // Vérifier les articles et calculer le total
      let totalAmount = 0;
      const orderItems = [];

      for (const item of items) {
        if (item.product_id) {
          // Article individuel
          const productQuery = `
            SELECT id, name, price, stock 
            FROM products 
            WHERE id = $1 AND is_active = true
          `;
          const productResult = await client.query(productQuery, [item.product_id]);

          if (productResult.rows.length === 0) {
            throw new Error(`Produit ${item.product_id} non trouvé ou indisponible`);
          }

          const product = productResult.rows[0];

          if (product.stock < item.quantity) {
            throw new Error(`Stock insuffisant pour ${product.name}. Stock disponible: ${product.stock}`);
          }

          const itemTotal = product.price * item.quantity;
          totalAmount += itemTotal;

          orderItems.push({
            product_id: product.id,
            pack_id: null,
            item_name: product.name,
            item_price: product.price,
            quantity: item.quantity,
            item_type: 'product'
          });

        } else if (item.pack_id) {
          // Pack
          const packQuery = `
            SELECT id, name, price 
            FROM packs 
            WHERE id = $1 AND is_active = true
          `;
          const packResult = await client.query(packQuery, [item.pack_id]);

          if (packResult.rows.length === 0) {
            throw new Error(`Pack ${item.pack_id} non trouvé ou indisponible`);
          }

          const pack = packResult.rows[0];

          // Vérifier le stock des produits du pack
          const packItemsQuery = `
            SELECT pi.quantity as pack_quantity, p.name, p.stock
            FROM pack_items pi
            JOIN products p ON pi.product_id = p.id
            WHERE pi.pack_id = $1 AND p.is_active = true
          `;
          const packItemsResult = await client.query(packItemsQuery, [item.pack_id]);

          for (const packItem of packItemsResult.rows) {
            const requiredStock = packItem.pack_quantity * item.quantity;
            if (packItem.stock < requiredStock) {
              throw new Error(`Stock insuffisant pour ${packItem.name} dans le pack ${pack.name}. Stock requis: ${requiredStock}, disponible: ${packItem.stock}`);
            }
          }

          const itemTotal = pack.price * item.quantity;
          totalAmount += itemTotal;

          orderItems.push({
            product_id: null,
            pack_id: pack.id,
            item_name: pack.name,
            item_price: pack.price,
            quantity: item.quantity,
            item_type: 'pack'
          });
        }
      }

      // Gérer l'utilisation des points
      let pointsDiscount = 0;
      if (userId && points_used > 0) {
        const canUsePoints = await PointsService.canUsePoints(userId, points_used);
        if (!canUsePoints) {
          throw new Error('Solde de points insuffisant');
        }

        pointsDiscount = PointsService.pointsToFcfa(points_used);
        totalAmount = Math.max(0, totalAmount - pointsDiscount);
      }

      // Créer la commande
      const orderQuery = `
        INSERT INTO orders (
          user_id, customer_name, customer_phone, customer_email, customer_address,
          total_amount, points_used, payment_method, notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
      `;

      const orderResult = await client.query(orderQuery, [
        userId, customer_name, customer_phone, customer_email, customer_address,
        totalAmount, points_used || 0, payment_method, notes
      ]);

      const order = orderResult.rows[0];

      // Créer les articles de commande et décrémenter le stock
      for (const orderItem of orderItems) {
        // Insérer l'article de commande
        const orderItemQuery = `
          INSERT INTO order_items (
            order_id, product_id, pack_id, item_name, item_price, quantity, item_type
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `;

        await client.query(orderItemQuery, [
          order.id, orderItem.product_id, orderItem.pack_id,
          orderItem.item_name, orderItem.item_price, orderItem.quantity, orderItem.item_type
        ]);

        // Décrémenter le stock
        if (orderItem.item_type === 'product') {
          const updateStockQuery = `
            UPDATE products 
            SET stock = stock - $1 
            WHERE id = $2
          `;
          await client.query(updateStockQuery, [orderItem.quantity, orderItem.product_id]);

        } else if (orderItem.item_type === 'pack') {
          // Décrémenter le stock de chaque produit du pack
          const packItemsQuery = `
            SELECT product_id, quantity 
            FROM pack_items 
            WHERE pack_id = $1
          `;
          const packItemsResult = await client.query(packItemsQuery, [orderItem.pack_id]);

          for (const packItem of packItemsResult.rows) {
            const updateStockQuery = `
              UPDATE products 
              SET stock = stock - $1 
              WHERE id = $2
            `;
            await client.query(updateStockQuery, [
              packItem.quantity * orderItem.quantity, 
              packItem.product_id
            ]);
          }
        }
      }

      // Déduire les points utilisés
      if (userId && points_used > 0) {
        await PointsService.deductPoints(
          userId,
          points_used,
          `Points utilisés pour la commande ${order.order_number}`,
          order.id,
          client
        );
      }

      // Calculer et attribuer les points gagnés
      let pointsEarned = 0;
      if (userId && totalAmount > 0) {
        const earnedResult = await PointsService.awardOrderPoints(
          userId,
          totalAmount,
          order.id,
          client
        );
        
        if (earnedResult) {
          pointsEarned = earnedResult.transaction.points;
          
          // Mettre à jour la commande avec les points gagnés
          await client.query(
            'UPDATE orders SET points_earned = $1 WHERE id = $2',
            [pointsEarned, order.id]
          );
        }
      }

      // Compléter le parrainage si c'est la première commande
      let referralBonus = null;
      if (userId) {
        referralBonus = await ReferralService.completeReferral(userId, order.id);
      }

      // Mettre à jour le total dépensé de l'utilisateur
      if (userId) {
        await client.query(
          'UPDATE users SET total_spent = total_spent + $1 WHERE id = $2',
          [totalAmount, userId]
        );
      }

      await client.query('COMMIT');

      // Récupérer la commande complète
      const fullOrderQuery = `
        SELECT 
          o.*,
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'pack_id', oi.pack_id,
              'item_name', oi.item_name,
              'item_price', oi.item_price,
              'quantity', oi.quantity,
              'item_type', oi.item_type
            )
          ) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE o.id = $1
        GROUP BY o.id
      `;
      const fullOrderResult = await client.query(fullOrderQuery, [order.id]);

      res.status(201).json({
        success: true,
        message: 'Commande créée avec succès',
        data: {
          order: fullOrderResult.rows[0],
          points_earned: pointsEarned,
          points_discount: pointsDiscount,
          referral_bonus: referralBonus
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Obtenir les commandes de l'utilisateur
  static async getUserOrders(req, res, next) {
    try {
      const userId = req.user.id;
      const { page, limit, sort, order } = req.pagination;
      const { status } = req.query;

      let whereConditions = ['o.user_id = $1'];
      let queryParams = [userId];
      let paramIndex = 2;

      if (status) {
        whereConditions.push(`o.order_status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }

      const whereClause = whereConditions.join(' AND ');
      const offset = (page - 1) * limit;

      const query = `
        SELECT 
          o.id, o.order_number, o.total_amount, o.points_used, o.points_earned,
          o.payment_method, o.payment_status, o.order_status, o.created_at,
          COUNT(oi.id) as items_count
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE ${whereClause}
        GROUP BY o.id
        ORDER BY o.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM orders o
        WHERE ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          orders: result.rows,
          pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
          }
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir une commande par ID
  static async getOrderById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      let whereClause = 'o.id = $1';
      let queryParams = [id];

      // Si c'est un utilisateur normal, il ne peut voir que ses propres commandes
      if (userId && !req.admin) {
        whereClause += ' AND o.user_id = $2';
        queryParams.push(userId);
      }

      const query = `
        SELECT 
          o.*,
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'pack_id', oi.pack_id,
              'item_name', oi.item_name,
              'item_price', oi.item_price,
              'quantity', oi.quantity,
              'item_type', oi.item_type
            )
          ) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE ${whereClause}
        GROUP BY o.id
      `;

      const result = await pool.query(query, queryParams);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      res.json({
        success: true,
        data: {
          order: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Mettre à jour le statut d'une commande (admin)
  static async updateOrderStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { order_status, payment_status, notes } = req.body;

      // Vérifier que la commande existe
      const existingQuery = 'SELECT * FROM orders WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      const updateQuery = `
        UPDATE orders 
        SET 
          order_status = COALESCE($1, order_status),
          payment_status = COALESCE($2, payment_status),
          notes = COALESCE($3, notes),
          updated_at = NOW()
        WHERE id = $4
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [
        order_status, payment_status, notes, id
      ]);

      res.json({
        success: true,
        message: 'Statut de commande mis à jour avec succès',
        data: {
          order: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir toutes les commandes (admin)
  static async getAllOrdersAdmin(req, res, next) {
    try {
      const { page, limit, sort, order } = req.pagination;
      const { status, payment_status, search } = req.query;

      let whereConditions = [];
      let queryParams = [];
      let paramIndex = 1;

      if (status) {
        whereConditions.push(`o.order_status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }

      if (payment_status) {
        whereConditions.push(`o.payment_status = $${paramIndex}`);
        queryParams.push(payment_status);
        paramIndex++;
      }

      if (search) {
        whereConditions.push(`(o.order_number ILIKE $${paramIndex} OR o.customer_name ILIKE $${paramIndex} OR o.customer_phone ILIKE $${paramIndex})`);
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const offset = (page - 1) * limit;

      const query = `
        SELECT 
          o.id, o.order_number, o.customer_name, o.customer_phone, o.customer_email,
          o.total_amount, o.points_used, o.points_earned, o.payment_method,
          o.payment_status, o.order_status, o.created_at,
          COUNT(oi.id) as items_count,
          u.first_name, u.last_name
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        LEFT JOIN users u ON o.user_id = u.id
        ${whereClause}
        GROUP BY o.id, u.first_name, u.last_name
        ORDER BY o.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM orders o
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          orders: result.rows,
          pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
          }
        }
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = OrdersController;