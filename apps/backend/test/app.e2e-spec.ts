import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('CloudOps Manager E2E Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Apply global prefix like in main.ts
    app.setGlobalPrefix('api/v1');
    
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    
    // Enable CORS
    app.enableCors();
    
    prisma = app.get<PrismaService>(PrismaService);
    
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      // Health endpoint returns wrapped response with success/data structure
      expect(response.body).toBeDefined();
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.status).toBe('ok');
      expect(response.body.data.uptime).toBeDefined();
      expect(response.body.data.timestamp).toBeDefined();
    });
  });

  describe('API Integration Flow', () => {
    it('should have authentication endpoints available', async () => {
      // Test that auth endpoints exist (even if they return error)
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({});
      
      // Should get validation error, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have projects endpoints available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/projects');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have servers endpoints available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/servers');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have applications endpoints available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/applications');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have dashboard endpoint available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/dashboard/summary');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have alerts endpoints available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/alerts');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });

    it('should have users endpoint available', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/users');
      
      // Should get 401 unauthorized, not 404
      expect(response.status).not.toBe(404);
    });
  });

  describe('Database Connection', () => {
    it('should connect to database successfully', async () => {
      // Test database connection by counting users
      const userCount = await prisma.user.count();
      expect(userCount).toBeGreaterThanOrEqual(0);
    });

    it('should be able to query projects', async () => {
      const projectCount = await prisma.project.count();
      expect(projectCount).toBeGreaterThanOrEqual(0);
    });

    it('should be able to query servers', async () => {
      const serverCount = await prisma.server.count();
      expect(serverCount).toBeGreaterThanOrEqual(0);
    });
  });
});
