import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      first_name: true,
      last_name: true,
      role: true,
      created_at: true,
    },
    orderBy: { created_at: 'asc' }
  });

  console.log('\n📋 Users in database:\n');
  users.forEach((user, i) => {
    console.log(`${i + 1}. ${user.email}`);
    console.log(`   Name: ${user.first_name} ${user.last_name}`);
    console.log(`   Role: ${user.role}`);
    console.log(`   Created: ${user.created_at.toISOString()}`);
    console.log('');
  });

  const servers = await prisma.server.findMany({
    select: {
      id: true,
      name: true,
      provider: true,
      status: true,
      environment: {
        select: {
          name: true,
        }
      }
    }
  });

  console.log('\n🖥️  Servers in database:\n');
  servers.forEach((server, i) => {
    console.log(`${i + 1}. ${server.name} (${server.provider})`);
    console.log(`   Status: ${server.status}`);
    console.log(`   Environment: ${server.environment?.name || 'N/A'}`);
    console.log('');
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
