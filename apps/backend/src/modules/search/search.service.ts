import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  async search(query: string) {
    if (!query || query.trim().length < 2) {
      return { projects: [], servers: [], applications: [] };
    }

    const searchTerm = query.toLowerCase().trim();

    const [projects, servers, applications] = await Promise.all([
      this.prisma.project.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
        },
        take: 5,
      }),
      this.prisma.server.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { ip_address: { contains: searchTerm, mode: 'insensitive' } },
            { provider: { contains: searchTerm, mode: 'insensitive' } },
            { region: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          ip_address: true,
          provider: true,
          region: true,
          status: true,
          environment: {
            select: {
              name: true,
            },
          },
        },
        take: 5,
      }),
      this.prisma.application.findMany({
        where: {
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { version: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          name: true,
          version: true,
          status: true,
          server: {
            select: {
              name: true,
            },
          },
        },
        take: 5,
      }),
    ]);

    return {
      projects,
      servers,
      applications,
      total: projects.length + servers.length + applications.length,
    };
  }
}
