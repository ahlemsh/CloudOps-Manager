import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { TokenResponseDto } from './dto/token-response.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { EmailService } from './email.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly SALT_ROUNDS = 12;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  
  async register(dto: RegisterDto): Promise<TokenResponseDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password_hash: passwordHash,
        first_name: dto.firstName,
        last_name: dto.lastName,
        role: dto.role,
      },
    });

    this.logger.log(`New user registered: ${user.email}`);
    return this.generateTokens(user.id, user.email, user.role);
  }


  async login(dto: LoginDto): Promise<TokenResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    this.logger.log(`User logged in: ${user.email}`);
    return this.generateTokens(user.id, user.email, user.role);
  }

 
  async refresh(userId: string, email: string, role: string): Promise<TokenResponseDto> {
    return this.generateTokens(userId, email, role);
  }

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true },
    });

    if (user) {
      const token = randomBytes(32).toString('hex');
      const tokenHash = createHash('sha256').update(token).digest('hex');
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await this.prisma.passwordResetToken.upsert({
        where: { user_id: user.id },
        create: {
          user_id: user.id,
          token_hash: tokenHash,
          expires_at: expiresAt,
        },
        update: {
          token_hash: tokenHash,
          expires_at: expiresAt,
          created_at: new Date(),
        },
      });

      const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:3000');
      const resetUrl = new URL('/reset-password', frontendUrl);
      resetUrl.searchParams.set('token', token);

      try {
        await this.emailService.sendPasswordResetEmail(user.email, resetUrl.toString());
      } catch (error) {
        await this.prisma.passwordResetToken.deleteMany({
          where: { user_id: user.id, token_hash: tokenHash },
        });
        throw error;
      }
    }

    return {
      message: 'If an account exists for this email, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, password: string): Promise<{ message: string }> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { token_hash: tokenHash },
    });

    if (!resetToken || resetToken.expires_at <= new Date()) {
      throw new UnauthorizedException('Reset token is invalid or expired.');
    }

    const passwordHash = await bcrypt.hash(password, this.SALT_ROUNDS);
    await this.prisma.$transaction(async (transaction) => {
      const consumedToken = await transaction.passwordResetToken.deleteMany({
        where: {
          id: resetToken.id,
          token_hash: tokenHash,
          expires_at: { gt: new Date() },
        },
      });
      if (consumedToken.count !== 1) {
        throw new UnauthorizedException('Reset token is invalid or expired.');
      }

      await transaction.user.update({
        where: { id: resetToken.user_id },
        data: { password_hash: passwordHash },
      });
    });

    return { message: 'Password has been reset successfully.' };
  }

 
  async logout(userId: string): Promise<{ message: string }> {
    this.logger.log(`User logged out: ${userId}`);
    return { message: 'Logged out successfully' };
  }

  
  async getMe(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        first_name: true,
        last_name: true,
        role: true,
        is_active: true,
        created_at: true,
      },
    });
  }


  private generateTokens(
    userId: string,
    email: string,
    role: string,
  ): TokenResponseDto {
    const payload: JwtPayload = { sub: userId, email, role };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET', 'change_me_in_production'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>(
        'JWT_REFRESH_SECRET',
        'change_me_in_production_refresh',
      ),
      expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
    });

    return { accessToken, refreshToken };
  }
}
