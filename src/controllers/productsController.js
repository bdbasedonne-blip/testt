const pool = require('../config/database');

class ProductsController {
  // Obtenir tous les produits (public)
  static async getAllProducts(req, res, next) {
    try {
      const { page, limit, sort, order } = req.pagination;
      const { category_id, search, min_price, max_price } = req.query;

      let whereConditions = ['p.is_active = true'];
      let queryParams = [];
      let paramIndex = 1;

      // Filtrer par catégorie
      if (category_id) {
        whereConditions.push(`p.category_id = $${paramIndex}`);
        queryParams.push(category_id);
        paramIndex++;
      }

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

      // Requête principale
      const query = `
        SELECT 
          p.id, p.name, p.description, p.price, p.stock, p.image, p.created_at,
          c.id as category_id, c.name as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        ${whereClause}
        ORDER BY p.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM products p
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          products: result.rows,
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

  // Obtenir un produit par ID (public)
  static async getProductById(req, res, next) {
    try {
      const { id } = req.params;

      const query = `
        SELECT 
          p.id, p.name, p.description, p.price, p.stock, p.image, p.created_at, p.updated_at,
          c.id as category_id, c.name as category_name, c.description as category_description
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = $1 AND p.is_active = true
      `;

      const result = await pool.query(query, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      res.json({
        success: true,
        data: {
          product: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Créer un produit (admin)
  static async createProduct(req, res, next) {
    try {
      const { name, description, price, stock, category_id, image } = req.validatedData;

      // Vérifier que la catégorie existe
      const categoryQuery = 'SELECT id FROM categories WHERE id = $1';
      const categoryResult = await pool.query(categoryQuery, [category_id]);

      if (categoryResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      const insertQuery = `
        INSERT INTO products (name, description, price, stock, category_id, image)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [
        name, description, price, stock, category_id, image
      ]);

      res.status(201).json({
        success: true,
        message: 'Produit créé avec succès',
        data: {
          product: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Mettre à jour un produit (admin)
  static async updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, price, stock, category_id, image, is_active } = req.body;

      // Vérifier que le produit existe
      const existingQuery = 'SELECT id FROM products WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      // Vérifier la catégorie si fournie
      if (category_id) {
        const categoryQuery = 'SELECT id FROM categories WHERE id = $1';
        const categoryResult = await pool.query(categoryQuery, [category_id]);

        if (categoryResult.rows.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'Catégorie non trouvée'
          });
        }
      }

      const updateQuery = `
        UPDATE products 
        SET 
          name = COALESCE($1, name),
          description = COALESCE($2, description),
          price = COALESCE($3, price),
          stock = COALESCE($4, stock),
          category_id = COALESCE($5, category_id),
          image = COALESCE($6, image),
          is_active = COALESCE($7, is_active),
          updated_at = NOW()
        WHERE id = $8
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [
        name, description, price, stock, category_id, image, is_active, id
      ]);

      res.json({
        success: true,
        message: 'Produit mis à jour avec succès',
        data: {
          product: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer un produit (admin)
  static async deleteProduct(req, res, next) {
    try {
      const { id } = req.params;

      // Vérifier que le produit existe
      const existingQuery = 'SELECT id FROM products WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      // Soft delete - marquer comme inactif
      const deleteQuery = `
        UPDATE products 
        SET is_active = false, updated_at = NOW()
        WHERE id = $1
        RETURNING *
      `;

      const result = await pool.query(deleteQuery, [id]);

      res.json({
        success: true,
        message: 'Produit supprimé avec succès',
        data: {
          product: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir tous les produits pour admin (incluant inactifs)
  static async getAllProductsAdmin(req, res, next) {
    try {
      const { page, limit, sort, order } = req.pagination;
      const { category_id, search, is_active } = req.query;

      let whereConditions = [];
      let queryParams = [];
      let paramIndex = 1;

      // Filtrer par statut actif/inactif
      if (is_active !== undefined) {
        whereConditions.push(`p.is_active = $${paramIndex}`);
        queryParams.push(is_active === 'true');
        paramIndex++;
      }

      // Filtrer par catégorie
      if (category_id) {
        whereConditions.push(`p.category_id = $${paramIndex}`);
        queryParams.push(category_id);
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
          c.name as category_name
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        ${whereClause}
        ORDER BY p.${sort} ${order}
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;

      queryParams.push(limit, offset);
      const result = await pool.query(query, queryParams);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM products p
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams.slice(0, -2));

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          products: result.rows,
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

module.exports = ProductsController;