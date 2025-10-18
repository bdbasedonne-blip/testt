# School Supplies E-commerce API

API REST complète pour un site e-commerce de fournitures scolaires avec système de parrainage et points de fidélité.

## 🚀 Fonctionnalités

### Authentification & Utilisateurs
- ✅ Inscription/Connexion utilisateurs avec JWT
- ✅ Gestion des profils utilisateurs
- ✅ Authentification admin séparée
- ✅ Codes de parrainage uniques automatiques

### Système de Parrainage
- ✅ Génération automatique de codes de parrainage
- ✅ Validation des codes de parrainage
- ✅ Attribution de bonus au parrain et parrainé
- ✅ Suivi des parrainages (pending/completed)
- ✅ Statistiques de parrainage

### Points de Fidélité
- ✅ Gain de points sur les achats (configurable)
- ✅ Utilisation des points pour réduire le prix
- ✅ Bonus de parrainage en points
- ✅ Historique des transactions de points
- ✅ Conversion points ↔ FCFA

### Catalogue & Commandes
- ✅ Gestion des catégories de produits
- ✅ Produits individuels avec stock
- ✅ Packs de produits regroupés
- ✅ Système de commandes complet
- ✅ Gestion automatique des stocks
- ✅ Support Orange Money & paiement cash

### Administration
- ✅ Interface admin complète
- ✅ Gestion des produits/catégories/packs
- ✅ Suivi des commandes et statuts
- ✅ Statistiques globales
- ✅ Attribution manuelle de points

## 🛠️ Installation

### Prérequis
- Node.js 16+
- PostgreSQL 12+
- npm ou yarn

### Configuration

1. **Cloner le projet**
```bash
git clone <repository-url>
cd school-supplies-ecommerce
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configuration de l'environnement**
```bash
cp .env.example .env
```

Éditer le fichier `.env` avec vos paramètres :

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=school_supplies_db
DB_USER=your_username
DB_PASSWORD=your_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3000
NODE_ENV=development

# Points System Configuration
POINTS_PER_FCFA=1
REFERRAL_BONUS_POINTS=1000
MINIMUM_ORDER_FOR_POINTS=5000

# Frontend URL (for referral links)
FRONTEND_URL=http://localhost:3000
```

4. **Créer la base de données**
```bash
# Créer la base de données PostgreSQL
createdb school_supplies_db

# Exécuter les migrations
npm run migrate
```

5. **Démarrer le serveur**
```bash
# Développement
npm run dev

# Production
npm start
```

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentification

#### Inscription utilisateur
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "motdepasse123",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+225 01 02 03 04 05",
  "address": "Abidjan, Cocody",
  "referral_code": "ABC12345" // optionnel
}
```

#### Connexion utilisateur
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "motdepasse123"
}
```

#### Connexion admin
```http
POST /api/auth/admin/login
Content-Type: application/json

{
  "email": "admin@schoolsupplies.com",
  "password": "admin123"
}
```

### Produits

#### Lister les produits
```http
GET /api/products?page=1&limit=20&category_id=uuid&search=cahier&min_price=1000&max_price=5000
```

#### Détails d'un produit
```http
GET /api/products/{id}
```

#### Créer un produit (Admin)
```http
POST /api/products
Authorization: Bearer {admin_token}
Content-Type: application/json

{
  "name": "Cahier 200 pages",
  "description": "Cahier grand format ligné",
  "price": 1500,
  "stock": 50,
  "category_id": "uuid",
  "image": "https://example.com/image.jpg"
}
```

### Commandes

#### Créer une commande
```http
POST /api/orders
Authorization: Bearer {token} // optionnel
Content-Type: application/json

{
  "items": [
    {
      "product_id": "uuid",
      "quantity": 2
    },
    {
      "pack_id": "uuid",
      "quantity": 1
    }
  ],
  "customer_name": "John Doe",
  "customer_phone": "+225 01 02 03 04 05",
  "customer_email": "john@example.com",
  "customer_address": "Abidjan, Cocody",
  "payment_method": "orange_money", // "cash", "orange_money", "points"
  "points_used": 500, // optionnel
  "notes": "Livraison rapide svp"
}
```

#### Mes commandes
```http
GET /api/orders/my-orders?page=1&limit=10&status=pending
Authorization: Bearer {token}
```

### Points de Fidélité

#### Mon solde de points
```http
GET /api/points/balance
Authorization: Bearer {token}
```

#### Historique des points
```http
GET /api/points/history?page=1&limit=20
Authorization: Bearer {token}
```

#### Calculer les points pour un montant
```http
GET /api/points/calculate?amount=10000
```

### Parrainage

#### Mon code de parrainage
```http
GET /api/referrals/my-code
Authorization: Bearer {token}
```

#### Valider un code de parrainage
```http
GET /api/referrals/validate/{code}
```

#### Mes statistiques de parrainage
```http
GET /api/referrals/stats
Authorization: Bearer {token}
```

#### Tableau de bord parrainage
```http
GET /api/referrals/dashboard
Authorization: Bearer {token}
```

## 🗃️ Structure de la Base de Données

### Tables principales
- `users` - Utilisateurs avec codes de parrainage
- `referrals` - Suivi des parrainages
- `points_transactions` - Historique des points
- `categories` - Catégories de produits
- `products` - Produits individuels
- `packs` - Packs de produits
- `pack_items` - Articles dans les packs
- `orders` - Commandes
- `order_items` - Articles commandés
- `admin_users` - Administrateurs

### Fonctionnalités automatiques
- Génération automatique des codes de parrainage
- Numéros de commande automatiques
- Calcul automatique des points
- Gestion automatique des stocks
- Timestamps automatiques

## 🎯 Système de Points

### Règles par défaut
- **1 FCFA = 1 point** (configurable)
- **Commande minimum : 5000 FCFA** pour gagner des points
- **Bonus parrainage : 1000 points** pour le parrain
- **Bonus bienvenue : 500 points** pour le parrainé

### Types de transactions
- `earned` - Points gagnés manuellement
- `order_bonus` - Points gagnés sur commande
- `referral_bonus` - Bonus de parrainage
- `spent` - Points dépensés

## 🔐 Sécurité

### Mesures implémentées
- ✅ Authentification JWT
- ✅ Hachage des mots de passe (bcrypt)
- ✅ Rate limiting (100 req/15min)
- ✅ Validation des données (Joi)
- ✅ Protection CORS
- ✅ Headers de sécurité (Helmet)
- ✅ Gestion d'erreurs sécurisée

### Rôles & Permissions
- **Utilisateur** : Commandes, points, parrainage
- **Admin** : Gestion complète + statistiques
- **Super Admin** : Toutes permissions

## 🚀 Déploiement

### Variables d'environnement production
```env
NODE_ENV=production
DB_HOST=your_production_db_host
DB_PASSWORD=strong_production_password
JWT_SECRET=very_strong_jwt_secret_key
FRONTEND_URL=https://your-frontend-domain.com
```

### Commandes de déploiement
```bash
# Build (si nécessaire)
npm run build

# Migration en production
NODE_ENV=production npm run migrate

# Démarrage
npm start
```

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📝 License

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 📞 Support

Pour toute question ou support :
- Email: support@schoolsupplies.com
- Documentation API: `/api/health`

---

**Développé avec ❤️ pour les fournitures scolaires en Côte d'Ivoire**