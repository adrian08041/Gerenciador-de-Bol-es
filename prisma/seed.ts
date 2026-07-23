import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@boloes.local').toLowerCase();
  const senha = process.env.SEED_ADMIN_SENHA ?? 'troque-esta-senha';
  const senhaHash = await bcrypt.hash(senha, 10);

  const organizador = await prisma.organizador.upsert({
    where: { email },
    // Re-grava a senha do .env a cada seed: sem isso, mudar SEED_ADMIN_SENHA
    // não teria efeito quando o organizador já existe (upsert sem update).
    update: { senhaHash },
    create: { nome: 'Organizador', email, senhaHash },
  });

  console.log(`Organizador pronto: ${organizador.email} (id ${organizador.id})`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
