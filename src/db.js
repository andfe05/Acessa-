// Responsável: Igor
// Conexão com o banco. Todo mundo importa daqui: import { prisma } from './db.js';
import 'dotenv/config';
import { PrismaClient } from './generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
export const prisma = new PrismaClient({ adapter });