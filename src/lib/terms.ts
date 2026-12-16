import {prisma} from '@/lib/prisma';

// Cada cambio crea una versión nueva; la vigente es la última.
export const currentTerms=()=>prisma.terms.findFirst({orderBy:{createdAt:'desc'}});
