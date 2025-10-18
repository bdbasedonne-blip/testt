const pool = require('../config/database');

class PacksController {
  // Obtenir tous les packs (public)
  static async getAllPacks(req, res, next) {
    try {
      const { page, limit, sort, order } = req.pagination;
      const { search, min_price, max_price } = req.query;

      let whereConditions = ['p.is_active = true'];
      let queryParams = [];
      let paramIndex = 1;

      // Recherche par nom
      if (search) {
        whereConditions.push(`p.name ILIKE $${paramIndex}`);
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      // Filtrer par prix minimum
      if (min_price) {
        whereConditions.push(`p.price >= $${paramIndex}`);
        queryParams.push(parseInt(min_price));
        paramIndex++;
      }

      // Filtrer par prix maximum
      if (max_price) {
        whereConditions.push(`p.price <= $${paramIndex}`);
        queryParams.push(parseInt(max_price));
        paramIndex++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const offset = (page - 1) * limit;

      const query = `
        SELECT 
          p.*,
          COUNT(pi.id) as items_count
        FROM packs p
        LEFT JOIN pack_items pi ON p.id = pi.pack_id
        ${whereClause}
        GROUP BY p.id
        ORDER BY p.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM packs p
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          packs: result.rows,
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

  // Obtenir un pack par ID avec ses articles (public)
  static async getPackById(req, res, next) {
    try {
      const { id } = req.params;

      // Récupérer le pack
      const packQuery = `
        SELECT * FROM packs 
        WHERE id = $1 AND is_active = true
      `;
      const packResult = await pool.query(packQuery, [id]);

      if (packResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Pack non trouvé'
        });
      }

      // Récupérer les articles du pack
      const itemsQuery = `
        SELECT 
          pi.quantity,
          p.id, p.name, p.description, p.price, p.image, p.stock,
          c.name as category_name
        FROM pack_items pi
        JOIN products p ON pi.product_id = p.id
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE pi.pack_id = $1 AND p.is_active = true
        ORDER BY p.name
      `;
      const itemsResult = await pool.query(itemsQuery, [id]);

      const pack = packResult.rows[0];
      pack.items = itemsResult.rows;

      // Calculer le prix total des articles individuels pour comparaison
      const individualTotal = itemsResult.rows.reduce((total, item) => {
        return total + (item.price * item.quantity);
      }, 0);

      pack.individual_total = individualTotal;
      pack.savings = individualTotal - pack.price;

      res.json({
        success: true,
        data: {
          pack
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Créer un pack (admin)
  static async createPack(req, res, next) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const { name, description, price, image, items } = req.validatedData;

      // Vérifier que tous les produits existent
      const productIds = items.map(item => item.product_id);
      const productsQuery = `
        SELECT id, name, stock 
        FROM products 
        WHERE id = ANY($1) AND is_active = true
      `;
      const productsResult = await client.query(productsQuery, [productIds]);

      if (productsResult.rows.length !== productIds.length) {
        throw new Error('Un ou plusieurs produits sont introuvables ou inactifs');
      }

      // Créer le pack
      const packQuery = `
        INSERT INTO packs (name, description, price, image)
        VALUES ($1, $2, $3, $4)
        RETURNING *
      `;
      const packResult = await client.query(packQuery, [name, description, price, image]);
      const pack = packResult.rows[0];

      // Ajouter les articles du pack
      for (const item of items) {
        const itemQuery = `
          INSERT INTO pack_items (pack_id, product_id, quantity)
          VALUES ($1, $2, $3)
        `;
        await client.query(itemQuery, [pack.id, item.product_id, item.quantity]);
      }

      await client.query('COMMIT');

      // Récupérer le pack complet avec ses articles
      const fullPackQuery = `
        SELECT 
          p.*,
          json_agg(
            json_build_object(
              'product_id', pr.id,
              'name', pr.name,
              'price', pr.price,
              'quantity', pi.quantity
            )
          ) as items
        FROM packs p
        LEFT JOIN pack_items pi ON p.id = pi.pack_id
        LEFT JOIN products pr ON pi.product_id = pr.id
        WHERE p.id = $1
        GROUP BY p.id
      `;
      const fullPackResult = await client.query(fullPackQuery, [pack.id]);

      res.status(201).json({
        success: true,
        message: 'Pack créé avec succès',
        data: {
          pack: fullPackResult.rows[0]
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Mettre à jour un pack (admin)
  static async updatePack(req, res, next) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      const { id } = req.params;
      const { name, description, price, image, is_active, items } = req.body;

      // Vérifier que le pack existe
      const existingQuery = 'SELECT id FROM packs WHERE id = $1';
      const existingResult = await client.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Pack non trouvé'
        });
      }

      // Mettre à jour le pack
      const updateQuery = `
        UPDATE packs 
        SET 
          name = COALESCE($1, name),
          description = COALESCE($2, description),
          price = COALESCE($3, price),
          image = COALESCE($4, image),
          is_active = COALESCE($5, is_active),
          updated_at = NOW()
        WHERE id = $6
        RETURNING *
      `;

      const result = await client.query(updateQuery, [
        name, description, price, image, is_active, id
      ]);

      // Si des articles sont fournis, les mettre à jour
      if (items && Array.isArray(items)) {
        // Supprimer les anciens articles
        await client.query('DELETE FROM pack_items WHERE pack_id = $1', [id]);

        // Vérifier que tous les produits existent
        const productIds = items.map(item => item.product_id);
        const productsQuery = `
          SELECT id FROM products 
          WHERE id = ANY($1) AND is_active = true
        `;
        const productsResult = await client.query(productsQuery, [productIds]);

        if (productsResult.rows.length !== productIds.length) {
          throw new Error('Un ou plusieurs produits sont introuvables ou inactifs');
        }

        // Ajouter les nouveaux articles
        for (const item of items) {
          const itemQuery = `
            INSERT INTO pack_items (pack_id, product_id, quantity)
            VALUES ($1, $2, $3)
          `;
          await client.query(itemQuery, [id, item.product_id, item.quantity]);
        }
      }

      await client.query('COMMIT');

      res.json({
        success: true,
        message: 'Pack mis à jour avec succès',
        data: {
          pack: result.rows[0]
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Supprimer un pack (admin)
  static async deletePack(req, res, next) {
    try {
      const { id } = req.params;

      // Vérifier que le pack existe
      const existingQuery = 'SELECT id FROM packs WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Pack non trouvé'
        });
      }

      // Soft delete - marquer comme inactif
      const deleteQuery = `
        UPDATE packs 
        SET is_active = false, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;

      const result = await pool.query(deleteQuery, [id]);

      res.json({
        success: true,
        message: 'Pack supprimé avec succès',
        data: {
          pack: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir tous les packs pour admin (incluant inactifs)
  static async getAllPacksAdmin(req, res, next) {
    try {
      const { page, limit, sort, order } = req.pagination;
      const { search, is_active } = req.query;

      let whereConditions = [];
      let queryParams = [];
      let paramIndex = 1;

      // Filtrer par statut actif/inactif
      if (is_active !== undefined) {
        whereConditions.push(`p.is_active = $${paramIndex}`);
        queryParams.push(is_active === 'true');
        paramIndex++;
      }

      // Recherche par nom
      if (search) {
        whereConditions.push(`p.name ILIKE $${paramIndex}`);
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';
      const offset = (page - 1) * limit;

      const query = `
        SELECT 
          p.*,
          COUNT(pi.id) as items_count
        FROM packs p
        LEFT JOIN pack_items pi ON p.id = pi.pack_id
        ${whereClause}
        GROUP BY p.id
        ORDER BY p.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM packs p
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          packs: result.rows,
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

module.exports = PacksController;