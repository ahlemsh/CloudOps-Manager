import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkUsers() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      first_name: true,
      last_name: true,
      email: true,
      role: true
    }
  });
  
  console.log('Total users:', users.length);
  console.log('\nUsers in database:');
  users.forEach(u => {
    console.log(`  - ${u.email} (${u.role}) - ${u.first_name} ${u.last_name}`);
  });
  
  await prisma.$disconnect();
}

checkUsers();
