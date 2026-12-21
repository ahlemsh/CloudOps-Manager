import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = 'cherifahlem.contact@gmail.com';
  const password = 'ahlem1234!';
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email,
      password_hash: hashedPassword,
      first_name: 'Ahlem',
      last_name: 'Cherif',
      role: 'ADMIN',
    },
  });

  console.log('\n✅ User created successfully!');
  console.log('Email:', user.email);
  console.log('Role:', user.role);
  console.log('Password:', password);
  console.log('\nYou can now login with these credentials!\n');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
