# CloudOps Manager - Guide d'Installation Détaillé

## Table des matières
1. [Installation avec Docker (Recommandé)](#installation-docker)
2. [Installation manuelle (Développement)](#installation-manuelle)
3. [Configuration](#configuration)
4. [Dépannage](#dépannage)

---

## Installation Docker (Recommandé) 🐳

### Prérequis
- Docker 20.10 ou supérieur
- Docker Compose 2.0 ou supérieur
- 2 Go de RAM minimum
- 10 Go d'espace disque

### Étapes d'installation

#### 1. Cloner le dépôt
```bash
git clone https://github.com/ahlemsh/CloudOps-Manager.git
cd CloudOps-Manager
```

#### 2. Configurer les variables d'environnement
```bash
cp .env.example .env
```

Éditez le fichier `.env` et modifiez au minimum :
```env
# IMPORTANT: Changez ces valeurs en production !
JWT_SECRET=votre-secret-jwt-unique-et-long
JWT_REFRESH_SECRET=votre-secret-refresh-unique-et-long
NEXTAUTH_SECRET=votre-secret-nextauth-unique-et-long
POSTGRES_PASSWORD=votre-mot-de-passe-postgres
```

#### 3. Démarrer tous les services
```bash
docker-compose up -d
```

Cela va :
- Créer la base de données PostgreSQL
- Construire et démarrer le backend NestJS
- Construire et démarrer le frontend Next.js
- Exécuter les migrations de base de données
- Charger les données de test

#### 4. Vérifier que les services sont démarrés
```bash
docker-compose ps
```

Vous devriez voir 3 services en état "Up" :
- `cloudops-db` (PostgreSQL)
- `cloudops-backend` (NestJS)
- `cloudops-frontend` (Next.js)

#### 5. Accéder à l'application

- **Frontend**: http://localhost:3000
- **API Backend**: http://localhost:3001/api/v1
- **Documentation API (Swagger)**: http://localhost:3001/api/docs

#### 6. Se connecter

Utilisez l'un des comptes de test :

**Administrateur**
- Email: `admin@cloudops.local`
- Mot de passe: `admin123`
- Permissions: Toutes

**DevOps**
- Email: `devops@cloudops.local`
- Mot de passe: `devops123`
- Permissions: CRUD sur projets, serveurs, applications, alertes

**Viewer**
- Email: `viewer@cloudops.local`
- Mot de passe: `viewer123`
- Permissions: Lecture seule

---

## Installation Manuelle (Développement) 💻

### Prérequis
- Node.js 20 ou supérieur
- PostgreSQL 15 ou supérieur
- npm 9 ou supérieur

### Étape 1 : Cloner et installer les dépendances

```bash
git clone https://github.com/ahlemsh/CloudOps-Manager.git
cd CloudOps-Manager
```

### Étape 2 : Configuration de la base de données

1. **Créer la base de données PostgreSQL**
```bash
psql -U postgres
CREATE DATABASE cloudops_db;
\q
```

2. **Configurer les variables d'environnement du backend**
```bash
cd apps/backend
cp .env.example .env
```

Éditez `apps/backend/.env` :
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/cloudops_db
JWT_SECRET=votre-secret-jwt
JWT_REFRESH_SECRET=votre-secret-refresh
PORT=3001
```

### Étape 3 : Installer et démarrer le backend

```bash
cd apps/backend
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run start:dev
```

Le backend sera accessible sur http://localhost:3001

### Étape 4 : Installer et démarrer le frontend

Ouvrez un nouveau terminal :

```bash
cd apps/frontend
npm install
```

Créez `apps/frontend/.env.local` :
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
BACKEND_URL=http://localhost:3001/api/v1
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=votre-secret-nextauth
```

Démarrez le frontend :
```bash
npm run dev
```

Le frontend sera accessible sur http://localhost:3000

---

## Configuration 🔧

### Variables d'environnement importantes

#### Backend (`apps/backend/.env`)
| Variable | Description | Défaut |
|----------|-------------|--------|
| `DATABASE_URL` | URL de connexion PostgreSQL | `postgresql://...` |
| `JWT_SECRET` | Secret pour les tokens JWT | À changer |
| `JWT_REFRESH_SECRET` | Secret pour les refresh tokens | À changer |
| `PORT` | Port du serveur backend | `3001` |

#### Frontend (`apps/frontend/.env.local`)
| Variable | Description | Défaut |
|----------|-------------|--------|
| `NEXT_PUBLIC_API_URL` | URL publique de l'API | `http://localhost:3001/api/v1` |
| `BACKEND_URL` | URL interne de l'API (SSR) | `http://localhost:3001/api/v1` |
| `NEXTAUTH_URL` | URL de l'application | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Secret NextAuth | À changer |

### Configuration AWS CloudWatch (Optionnel)

Pour activer la collecte de métriques réelles depuis AWS :

```env
AWS_ACCESS_KEY_ID=votre-access-key
AWS_SECRET_ACCESS_KEY=votre-secret-key
AWS_REGION=us-east-1
```

---

## Dépannage 🔍

### Le backend ne démarre pas

**Erreur : "Cannot connect to database"**
```bash
# Vérifier que PostgreSQL est démarré
docker-compose ps postgres

# Voir les logs de la base de données
docker-compose logs postgres

# Redémarrer PostgreSQL
docker-compose restart postgres
```

**Erreur : "Port 3001 already in use"**
```bash
# Trouver le processus utilisant le port
lsof -i :3001  # macOS/Linux
netstat -ano | findstr :3001  # Windows

# Changer le port dans .env
BACKEND_PORT=3002
```

### Le frontend ne démarre pas

**Erreur : "Failed to fetch API"**
- Vérifiez que le backend est démarré et accessible
- Vérifiez `NEXT_PUBLIC_API_URL` dans `.env.local`
- Essayez d'accéder directement à http://localhost:3001/api/v1/health

**Erreur : "NextAuth configuration error"**
- Vérifiez que `NEXTAUTH_SECRET` est défini dans `.env.local`
- Générez un nouveau secret : `openssl rand -base64 32`

### Problèmes Docker

**Les conteneurs ne démarrent pas**
```bash
# Voir les logs de tous les services
docker-compose logs

# Reconstruire les images
docker-compose build --no-cache
docker-compose up -d
```

**Erreur de migration Prisma**
```bash
# Réinitialiser la base de données (⚠️ perte de données)
docker-compose down -v
docker-compose up -d
```

### Réinitialiser complètement le projet

```bash
# Arrêter tous les conteneurs et supprimer les volumes
docker-compose down -v

# Supprimer les images
docker-compose down --rmi all

# Nettoyer les fichiers de build
rm -rf apps/backend/dist apps/backend/node_modules
rm -rf apps/frontend/.next apps/frontend/node_modules

# Redémarrer depuis zéro
docker-compose up -d --build
```

---

## Commandes utiles 📝

### Docker Compose

```bash
# Démarrer
docker-compose up -d

# Arrêter
docker-compose down

# Voir les logs
docker-compose logs -f [service]

# Reconstruire
docker-compose up -d --build

# Exécuter une commande dans un conteneur
docker-compose exec backend npx prisma migrate deploy
docker-compose exec backend npx prisma db seed
```

### Base de données

```bash
# Accéder au shell PostgreSQL
docker-compose exec postgres psql -U postgres -d cloudops_db

# Sauvegarder la base de données
docker-compose exec postgres pg_dump -U postgres cloudops_db > backup.sql

# Restaurer la base de données
docker-compose exec -T postgres psql -U postgres cloudops_db < backup.sql
```

### Tests

```bash
# Tests backend
cd apps/backend
npm test

# Tests avec couverture
npm run test:coverage

# Tests en mode watch
npm run test:watch
```

---

## Support 💬

Pour toute question ou problème :
1. Vérifiez d'abord cette documentation
2. Consultez les logs : `docker-compose logs`
3. Vérifiez les issues GitHub existantes
4. Ouvrez une nouvelle issue si nécessaire

---

**Dernière mise à jour** : Décembre 2026
