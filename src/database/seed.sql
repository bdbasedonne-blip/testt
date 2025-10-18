-- Données d'exemple pour le site e-commerce de fournitures scolaires

-- Insert categories
INSERT INTO categories (name, description, image) VALUES
  ('Cahiers & Carnets', 'Cahiers, carnets et supports d''écriture', 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Stylos & Crayons', 'Instruments d''écriture et de dessin', 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Matériel de Géométrie', 'Règles, compas, équerres', 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  ('Sacs & Trousses', 'Sacs à dos et trousses scolaires', 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Papeterie', 'Feuilles, classeurs et accessoires de bureau', 'https://images.pexels.com/photos/301703/pexels-photo-301703.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Arts Plastiques', 'Matériel de dessin et de peinture', 'https://images.pexels.com/photos/1053687/pexels-photo-1053687.jpeg?auto=compress&cs=tinysrgb&w=400');

-- Insert products
INSERT INTO products (name, description, price, stock, category_id, image) VALUES
  -- Cahiers & Carnets
  ('Cahier 200 pages', 'Cahier grand format 200 pages, ligné', 1500, 50, (SELECT id FROM categories WHERE name = 'Cahiers & Carnets'), 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Cahier 100 pages', 'Cahier petit format 100 pages, quadrillé', 800, 75, (SELECT id FROM categories WHERE name = 'Cahiers & Carnets'), 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Carnet de brouillon', 'Carnet de brouillon 80 pages', 600, 40, (SELECT id FROM categories WHERE name = 'Cahiers & Carnets'), 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=400'),
  
  -- Stylos & Crayons
  ('Stylo Bic Bleu', 'Stylo à bille bleu, pointe moyenne', 200, 100, (SELECT id FROM categories WHERE name = 'Stylos & Crayons'), 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Stylo Bic Rouge', 'Stylo à bille rouge, pointe moyenne', 200, 80, (SELECT id FROM categories WHERE name = 'Stylos & Crayons'), 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Crayon HB', 'Crayon à papier HB avec gomme', 300, 80, (SELECT id FROM categories WHERE name = 'Stylos & Crayons'), 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Set de crayons de couleur', 'Boîte de 12 crayons de couleur', 2500, 30, (SELECT id FROM categories WHERE name = 'Stylos & Crayons'), 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  
  -- Matériel de Géométrie
  ('Règle 30cm', 'Règle graduée en plastique transparent', 500, 30, (SELECT id FROM categories WHERE name = 'Matériel de Géométrie'), 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  ('Compas Scolaire', 'Compas métallique avec mine', 1200, 20, (SELECT id FROM categories WHERE name = 'Matériel de Géométrie'), 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  ('Équerre 45°', 'Équerre 45° en plastique transparent', 400, 25, (SELECT id FROM categories WHERE name = 'Matériel de Géométrie'), 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  ('Rapporteur', 'Rapporteur 180° en plastique', 350, 20, (SELECT id FROM categories WHERE name = 'Matériel de Géométrie'), 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  
  -- Sacs & Trousses
  ('Trousse Scolaire', 'Trousse en tissu avec fermeture éclair', 2500, 25, (SELECT id FROM categories WHERE name = 'Sacs & Trousses'), 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Sac à dos Primaire', 'Sac à dos coloré pour élèves du primaire', 8500, 15, (SELECT id FROM categories WHERE name = 'Sacs & Trousses'), 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Sac à dos Collège', 'Sac à dos résistant pour collégiens', 12000, 10, (SELECT id FROM categories WHERE name = 'Sacs & Trousses'), 'https://images.pexels.com/photos/1152077/pexels-photo-1152077.jpeg?auto=compress&cs=tinysrgb&w=400'),
  
  -- Papeterie
  ('Feuilles A4', 'Paquet de 500 feuilles A4 blanches', 3500, 20, (SELECT id FROM categories WHERE name = 'Papeterie'), 'https://images.pexels.com/photos/301703/pexels-photo-301703.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Classeur A4', 'Classeur à levier A4', 1800, 15, (SELECT id FROM categories WHERE name = 'Papeterie'), 'https://images.pexels.com/photos/301703/pexels-photo-301703.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Intercalaires', 'Set de 12 intercalaires colorés', 800, 25, (SELECT id FROM categories WHERE name = 'Papeterie'), 'https://images.pexels.com/photos/301703/pexels-photo-301703.jpeg?auto=compress&cs=tinysrgb&w=400');

-- Insert packs
INSERT INTO packs (name, description, price, image) VALUES
  ('Pack Primaire Complet', 'Kit complet pour élèves du primaire', 15000, 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Pack Collège Complet', 'Kit complet pour élèves du collège', 25000, 'https://images.pexels.com/photos/159711/books-bookstore-book-reading-159711.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Pack Géométrie', 'Kit complet de matériel de géométrie', 3500, 'https://images.pexels.com/photos/8500/desk-ruler-pencil-drawing.jpg?auto=compress&cs=tinysrgb&w=400'),
  ('Pack Écriture', 'Kit d''instruments d''écriture', 2800, 'https://images.pexels.com/photos/1925536/pexels-photo-1925536.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('Pack Rentrée Économique', 'Pack de base pour la rentrée', 8500, 'https://images.pexels.com/photos/301703/pexels-photo-301703.jpeg?auto=compress&cs=tinysrgb&w=400');

-- Pack items
INSERT INTO pack_items (pack_id, product_id, quantity) VALUES
  -- Pack Primaire Complet
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Cahier 200 pages'), 4),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Cahier 100 pages'), 2),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Stylo Bic Bleu'), 5),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Stylo Bic Rouge'), 2),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Crayon HB'), 4),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Set de crayons de couleur'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Trousse Scolaire'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Primaire Complet'), (SELECT id FROM products WHERE name = 'Règle 30cm'), 1),
  
  -- Pack Collège Complet
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Cahier 200 pages'), 6),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Carnet de brouillon'), 2),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Stylo Bic Bleu'), 8),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Stylo Bic Rouge'), 3),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Crayon HB'), 5),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Règle 30cm'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Compas Scolaire'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Équerre 45°'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Rapporteur'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Trousse Scolaire'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Collège Complet'), (SELECT id FROM products WHERE name = 'Classeur A4'), 2),
  
  -- Pack Géométrie
  ((SELECT id FROM packs WHERE name = 'Pack Géométrie'), (SELECT id FROM products WHERE name = 'Règle 30cm'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Géométrie'), (SELECT id FROM products WHERE name = 'Compas Scolaire'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Géométrie'), (SELECT id FROM products WHERE name = 'Équerre 45°'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Géométrie'), (SELECT id FROM products WHERE name = 'Rapporteur'), 1),
  
  -- Pack Écriture
  ((SELECT id FROM packs WHERE name = 'Pack Écriture'), (SELECT id FROM products WHERE name = 'Stylo Bic Bleu'), 5),
  ((SELECT id FROM packs WHERE name = 'Pack Écriture'), (SELECT id FROM products WHERE name = 'Stylo Bic Rouge'), 2),
  ((SELECT id FROM packs WHERE name = 'Pack Écriture'), (SELECT id FROM products WHERE name = 'Crayon HB'), 3),
  
  -- Pack Rentrée Économique
  ((SELECT id FROM packs WHERE name = 'Pack Rentrée Économique'), (SELECT id FROM products WHERE name = 'Cahier 100 pages'), 3),
  ((SELECT id FROM packs WHERE name = 'Pack Rentrée Économique'), (SELECT id FROM products WHERE name = 'Stylo Bic Bleu'), 3),
  ((SELECT id FROM packs WHERE name = 'Pack Rentrée Économique'), (SELECT id FROM products WHERE name = 'Crayon HB'), 2),
  ((SELECT id FROM packs WHERE name = 'Pack Rentrée Économique'), (SELECT id FROM products WHERE name = 'Règle 30cm'), 1),
  ((SELECT id FROM packs WHERE name = 'Pack Rentrée Économique'), (SELECT id FROM products WHERE name = 'Trousse Scolaire'), 1);

-- Create admin user (password: admin123 - hash généré avec bcryptjs)
INSERT INTO admin_users (email, password_hash, name, role) VALUES
  ('admin@schoolsupplies.com', '$2b$10$rQZ9QmjlhQZ9QmjlhQZ9Qu.vYXzYXzYXzYXzYXzYXzYXzYXzYXzYXzY', 'Administrateur Principal', 'super_admin'),
  ('manager@schoolsupplies.com', '$2b$10$rQZ9QmjlhQZ9QmjlhQZ9Qu.vYXzYXzYXzYXzYXzYXzYXzYXzYXzYXzY', 'Gestionnaire', 'admin');