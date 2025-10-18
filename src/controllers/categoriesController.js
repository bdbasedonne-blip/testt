const pool = require('../config/database');

class CategoriesController {
  // Obtenir toutes les catégories (public)
  static async getAllCategories(req, res, next) {
    try {
      const query = `
        SELECT 
          c.*,
          COUNT(p.id) as products_count
        FROM categories c
        LEFT JOIN products p ON c.id = p.category_id AND p.is_active = true
        GROUP BY c.id
        ORDER BY c.name ASC
      `;

      const result = await pool.query(query);

      res.json({
        success: true,
        data: {
          categories: result.rows
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir une catégorie par ID (public)
  static async getCategoryById(req, res, next) {
    try {
      const { id } = req.params;

      const query = `
        SELECT 
          c.*,
          COUNT(p.id) as products_count
        FROM categories c
        LEFT JOIN products p ON c.id = p.category_id AND p.is_active = true
        WHERE c.id = $1
        GROUP BY c.id
      `;

      const result = await pool.query(query, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      res.json({
        success: true,
        data: {
          category: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Obtenir les produits d'une catégorie (public)
  static async getCategoryProducts(req, res, next) {
    try {
      const { id } = req.params;
      const { page, limit, sort, order } = req.pagination;

      // Vérifier que la catégorie existe
      const categoryQuery = 'SELECT * FROM categories WHERE id = $1';
      const categoryResult = await pool.query(categoryQuery, [id]);

      if (categoryResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      const offset = (page - 1) * limit;

      const productsQuery = `
        SELECT 
          p.id, p.name, p.description, p.price, p.stock, p.image, p.created_at
        FROM products p
        WHERE p.category_id = $1 AND p.is_active = true
        ORDER BY p.${sort} ${order}
        LIMIT $2 OFFSET $3
      `;

      const productsResult = await pool.query(productsQuery, [id, limit, offset]);

      // Compter le total
      const countQuery = `
        SELECT COUNT(*) as total
        FROM products 
        WHERE category_id = $1 AND is_active = true
      `;
      const countResult = await pool.query(countQuery, [id]);

      const total = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);

      res.json({
        success: true,
        data: {
          category: categoryResult.rows[0],
          products: productsResult.rows,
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

  // Créer une catégorie (admin)
  static async createCategory(req, res, next) {
    try {
      const { name, description, image } = req.validatedData;

      const insertQuery = `
        INSERT INTO categories (name, description, image)
        VALUES ($1, $2, $3)
        RETURNING *
      `;

      const result = await pool.query(insertQuery, [name, description, image]);

      res.status(201).json({
        success: true,
        message: 'Catégorie créée avec succès',
        data: {
          category: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Mettre à jour une catégorie (admin)
  static async updateCategory(req, res, next) {
    try {
      const { id } = req.params;
      const { name, description, image } = req.body;

      // Vérifier que la catégorie existe
      const existingQuery = 'SELECT id FROM categories WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      const updateQuery = `
        UPDATE categories 
        SET 
          name = COALESCE($1, name),
          description = COALESCE($2, description),
          image = COALESCE($3, image),
          updated_at = NOW()
        WHERE id = $4
        RETURNING *
      `;

      const result = await pool.query(updateQuery, [name, description, image, id]);

      res.json({
        success: true,
        message: 'Catégorie mise à jour avec succès',
        data: {
          category: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }

  // Supprimer une catégorie (admin)
  static async deleteCategory(req, res, next) {
    try {
      const { id } = req.params;

      // Vérifier que la catégorie existe
      const existingQuery = 'SELECT id FROM categories WHERE id = $1';
      const existingResult = await pool.query(existingQuery, [id]);

      if (existingResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      // Vérifier qu'il n'y a pas de produits dans cette catégorie
      const productsQuery = 'SELECT COUNT(*) as count FROM products WHERE category_id = $1 AND is_active = true';
      const productsResult = await pool.query(productsQuery, [id]);

      if (parseInt(productsResult.rows[0].count) > 0) {
        return res.status(400).json({
          success: false,
          message: 'Impossible de supprimer une catégorie qui contient des produits actifs'
        });
      }

      const deleteQuery = 'DELETE FROM categories WHERE id = $1 RETURNING *';
      const result = await pool.query(deleteQuery, [id]);

      res.json({
        success: true,
        message: 'Catégorie supprimée avec succès',
        data: {
          category: result.rows[0]
        }
      });

    } catch (error) {
      next(error);
    }
  }
}

module.exports = CategoriesController;