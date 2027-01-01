-- Script pour créer des données de démo pour la présentation
-- À exécuter via psql ou DBeaver connecté à RDS

-- Utilisateur de démo (si pas déjà créé)
INSERT INTO "User" (id, email, password, name, role, "createdAt", "updatedAt")
VALUES 
  ('demo-user-1', 'wyssem.bouhamda@gmail.com', '$2b$10$YourHashedPasswordHere', 'Admin Demo', 'ADMIN', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Projet 1 : E-commerce Platform
INSERT INTO "Project" (id, name, description, status, "ownerId", "createdAt", "updatedAt")
VALUES 
  ('project-1', 'E-commerce Platform', 'Production environment for online store', 'ACTIVE', 'demo-user-1', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Serveurs du Projet 1
INSERT INTO "Server" (id, name, "ipAddress", status, "operatingSystem", provider, region, "projectId", "createdAt", "updatedAt")
VALUES 
  ('server-1-1', 'web-server-01', '10.0.1.10', 'RUNNING', 'Ubuntu 22.04', 'AWS', 'us-east-1', 'project-1', NOW(), NOW()),
  ('server-1-2', 'api-server-01', '10.0.1.20', 'RUNNING', 'Ubuntu 22.04', 'AWS', 'us-east-1', 'project-1', NOW(), NOW()),
  ('server-1-3', 'db-server-01', '10.0.2.10', 'RUNNING', 'Ubuntu 22.04', 'AWS', 'us-east-1', 'project-1', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Projet 2 : Mobile App API
INSERT INTO "Project" (id, name, description, status, "ownerId", "createdAt", "updatedAt")
VALUES 
  ('project-2', 'Mobile App API', 'Backend services for mobile application', 'ACTIVE', 'demo-user-1', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Serveurs du Projet 2
INSERT INTO "Server" (id, name, "ipAddress", status, "operatingSystem", provider, region, "projectId", "createdAt", "updatedAt")
VALUES 
  ('server-2-1', 'api-gateway-01', '10.0.3.10', 'RUNNING', 'Ubuntu 22.04', 'AWS', 'us-east-1', 'project-2', NOW(), NOW()),
  ('server-2-2', 'cache-server-01', '10.0.3.20', 'RUNNING', 'Ubuntu 22.04', 'AWS', 'us-east-1', 'project-2', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Métriques pour web-server-01 (dernières 24h, échantillon toutes les heures)
INSERT INTO "Metric" (id, "serverId", "metricType", value, unit, timestamp, "createdAt")
SELECT 
  'metric-' || generate_series || '-cpu',
  'server-1-1',
  'CPU',
  65 + (random() * 20)::numeric(5,2),
  'percentage',
  NOW() - (generate_series || ' hours')::interval,
  NOW()
FROM generate_series(0, 23);

INSERT INTO "Metric" (id, "serverId", "metricType", value, unit, timestamp, "createdAt")
SELECT 
  'metric-' || generate_series || '-memory',
  'server-1-1',
  'MEMORY',
  70 + (random() * 15)::numeric(5,2),
  'percentage',
  NOW() - (generate_series || ' hours')::interval,
  NOW()
FROM generate_series(0, 23);

INSERT INTO "Metric" (id, "serverId", "metricType", value, unit, timestamp, "createdAt")
SELECT 
  'metric-' || generate_series || '-disk',
  'server-1-1',
  'DISK',
  45 + (random() * 10)::numeric(5,2),
  'percentage',
  NOW() - (generate_series || ' hours')::interval,
  NOW()
FROM generate_series(0, 23);

-- Métriques pour api-server-01
INSERT INTO "Metric" (id, "serverId", "metricType", value, unit, timestamp, "createdAt")
SELECT 
  'metric-api-' || generate_series || '-cpu',
  'server-1-2',
  'CPU',
  55 + (random() * 25)::numeric(5,2),
  'percentage',
  NOW() - (generate_series || ' hours')::interval,
  NOW()
FROM generate_series(0, 23);

INSERT INTO "Metric" (id, "serverId", "metricType", value, unit, timestamp, "createdAt")
SELECT 
  'metric-api-' || generate_series || '-memory',
  'server-1-2',
  'MEMORY',
  60 + (random() * 20)::numeric(5,2),
  'percentage',
  NOW() - (generate_series || ' hours')::interval,
  NOW()
FROM generate_series(0, 23);

-- Alertes (quelques-unes pour montrer le système d'alertes)
INSERT INTO "Alert" (id, "serverId", "alertType", severity, message, status, "triggeredAt", "createdAt", "updatedAt")
VALUES 
  ('alert-1', 'server-1-1', 'CPU', 'WARNING', 'CPU usage exceeded 80%', 'ACTIVE', NOW() - interval '2 hours', NOW(), NOW()),
  ('alert-2', 'server-1-2', 'MEMORY', 'WARNING', 'Memory usage exceeded 85%', 'RESOLVED', NOW() - interval '5 hours', NOW(), NOW()),
  ('alert-3', 'server-1-3', 'DISK', 'CRITICAL', 'Disk usage exceeded 90%', 'ACTIVE', NOW() - interval '1 hour', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

-- Logs (échantillon de logs)
INSERT INTO "Log" (id, "serverId", level, message, source, timestamp, "createdAt")
VALUES 
  ('log-1', 'server-1-1', 'INFO', 'Server started successfully', 'system', NOW() - interval '1 day', NOW()),
  ('log-2', 'server-1-1', 'WARNING', 'High CPU usage detected', 'monitoring', NOW() - interval '2 hours', NOW()),
  ('log-3', 'server-1-2', 'ERROR', 'Database connection timeout', 'application', NOW() - interval '3 hours', NOW()),
  ('log-4', 'server-1-2', 'INFO', 'Request processed successfully', 'application', NOW() - interval '30 minutes', NOW()),
  ('log-5', 'server-1-3', 'CRITICAL', 'Disk space critically low', 'system', NOW() - interval '1 hour', NOW())
ON CONFLICT (id) DO NOTHING;

-- Afficher un résumé
SELECT 'Projets créés:' as info, COUNT(*) as count FROM "Project"
UNION ALL
SELECT 'Serveurs créés:', COUNT(*) FROM "Server"
UNION ALL
SELECT 'Métriques créées:', COUNT(*) FROM "Metric"
UNION ALL
SELECT 'Alertes créées:', COUNT(*) FROM "Alert"
UNION ALL
SELECT 'Logs créés:', COUNT(*) FROM "Log";
