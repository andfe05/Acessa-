// Responsável: Igor
// Conexão com o banco. Todo mundo importa daqui: import { prisma } from './db.js';
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

// max: 5 conexões por servidor. O Supabase grátis (modo sessão) aceita só 15 ao mesmo tempo,
// somando todos os servidores que usam o mesmo banco (o publicado e o de cada pessoa da equipe).
// Com o padrão (10), dois servidores já esgotavam as vagas e o banco recusava conexões.
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 });

export const prisma = new PrismaClient({ adapter });
