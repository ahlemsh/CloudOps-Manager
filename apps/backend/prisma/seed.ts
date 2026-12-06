import { PrismaClient, RoleName, ProjectStatus, EnvironmentType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱  Seeding database...');

  
  const SALT_ROUNDS = 12;

  const admin = await prisma.user.upsert({
    where: { email: 'wyssem.bouhamda@gmail.com' },
    update: {},
    create: {
      email: 'wyssem.bouhamda@gmail.com',
      password_hash: await bcrypt.hash('Admin1234!', SALT_ROUNDS),
      first_name: 'Wyssem',
      last_name: 'Bouhamda',
      role: RoleName.ADMIN,
      is_active: true,
    },
  });

  const devops = await prisma.user.upsert({
    where: { email: 'devops@cloudops.local' },
    update: {},
    create: {
      email: 'devops@cloudops.local',
      password_hash: await bcrypt.hash('Devops1234!', SALT_ROUNDS),
      first_name: 'Bob',
      last_name: 'DevOps',
      role: RoleName.DEVOPS,
      is_active: true,
    },
  });

  const viewer = await prisma.user.upsert({
    where: { email: 'viewer@cloudops.local' },
    update: {},
    create: {
      email: 'viewer@cloudops.local',
      password_hash: await bcrypt.hash('Viewer1234!', SALT_ROUNDS),
      first_name: 'Carol',
      last_name: 'Viewer',
      role: RoleName.VIEWER,
      is_active: true,
    },
  });

  console.log(`  ✅  Users created: ${admin.email}, ${devops.email}, ${viewer.email}`);


  const project = await prisma.project.upsert({
    where: { id: '3109a0d7-bc8f-4209-b38d-195b79721783' },
    update: {},
    create: {
      id: '3109a0d7-bc8f-4209-b38d-195b79721783',
      name: 'CloudOps Demo Project',
      description: 'Sample project created by the seed script.',
      status: ProjectStatus.ACTIVE,
      owner_id: admin.id,
    },
  });

  console.log(`  ✅  Project created: ${project.name}`);


  await prisma.projectMember.upsert({
    where: { project_id_user_id: { project_id: project.id, user_id: devops.id } },
    update: {},
    create: { project_id: project.id, user_id: devops.id },
  });

  await prisma.projectMember.upsert({
    where: { project_id_user_id: { project_id: project.id, user_id: viewer.id } },
    update: {},
    create: { project_id: project.id, user_id: viewer.id },
  });

  console.log('  ✅  Project members assigned');


  const envDev = await prisma.environment.create({
    data: {
      name: 'Development',
      type: EnvironmentType.DEVELOPMENT,
      project_id: project.id,
    },
  });

  const envStaging = await prisma.environment.create({
    data: {
      name: 'Staging',
      type: EnvironmentType.STAGING,
      project_id: project.id,
    },
  });

  const envProd = await prisma.environment.create({
    data: {
      name: 'Production',
      type: EnvironmentType.PRODUCTION,
      project_id: project.id,
    },
  });

  console.log(`  ✅  Environments created: ${envDev.name}, ${envStaging.name}, ${envProd.name}`);

  // Create sample servers
  const server1 = await prisma.server.create({
    data: {
      name: 'web-server-01',
      provider: 'AWS',
      region: 'us-east-1',
      ip_address: '54.123.45.67',
      cpu_cores: 4,
      ram_gb: 16,
      storage_gb: 100,
      status: 'RUNNING',
      environment_id: envProd.id,
    },
  });

  const server2 = await prisma.server.create({
    data: {
      name: 'api-server-01',
      provider: 'AWS',
      region: 'us-east-1',
      ip_address: '54.123.45.68',
      cpu_cores: 8,
      ram_gb: 32,
      storage_gb: 200,
      status: 'RUNNING',
      environment_id: envProd.id,
    },
  });

  const server3 = await prisma.server.create({
    data: {
      name: 'dev-server-01',
      provider: 'Azure',
      region: 'West Europe',
      ip_address: '20.45.78.90',
      cpu_cores: 2,
      ram_gb: 8,
      storage_gb: 50,
      status: 'RUNNING',
      environment_id: envDev.id,
    },
  });

  console.log(`  ✅  Servers created: ${server1.name}, ${server2.name}, ${server3.name}`);

  // Create sample metrics for servers
  const now = new Date();
  const metricsData = [];

  // Create metrics for the last 24 hours (one metric every hour)
  for (let i = 0; i < 24; i++) {
    const timestamp = new Date(now.getTime() - i * 60 * 60 * 1000);
    
    // Metrics for server1 - web server with moderate load
    metricsData.push({
      server_id: server1.id,
      cpu_percent: 45 + Math.random() * 20,
      ram_percent: 60 + Math.random() * 15,
      disk_percent: 55 + Math.random() * 5,
      network_in_kbps: 500 + Math.random() * 300,
      network_out_kbps: 400 + Math.random() * 200,
      recorded_at: timestamp,
    });

    // Metrics for server2 - api server with higher load
    metricsData.push({
      server_id: server2.id,
      cpu_percent: 65 + Math.random() * 15,
      ram_percent: 70 + Math.random() * 10,
      disk_percent: 45 + Math.random() * 5,
      network_in_kbps: 800 + Math.random() * 400,
      network_out_kbps: 700 + Math.random() * 300,
      recorded_at: timestamp,
    });

    // Metrics for server3 - dev server with low load
    metricsData.push({
      server_id: server3.id,
      cpu_percent: 25 + Math.random() * 15,
      ram_percent: 40 + Math.random() * 10,
      disk_percent: 35 + Math.random() * 5,
      network_in_kbps: 200 + Math.random() * 100,
      network_out_kbps: 150 + Math.random() * 80,
      recorded_at: timestamp,
    });
  }

  await prisma.metric.createMany({ data: metricsData });
  console.log(`  ✅  Created ${metricsData.length} metrics entries`);

  console.log('\n🎉  Seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('❌  Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
