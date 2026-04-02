import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { LoginDto } from '@/modules/auth/dto/login.dto';
import { RefreshTokenDto, RegisterDto } from '@/modules/auth/dto/register.dto';
import { HelperService } from '@/modules/helper/helper.service';
import { StripeService } from '@/modules/helper/stripe.service';
import { User } from '@/modules/users/entities/user.entity';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly helperService: HelperService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly stripeService: StripeService,
  ) {}
  async register(registerDto: RegisterDto) {
    const doesUserExists = await this.userRepository.findOne({
      where: {
        email: registerDto.email,
      },
    });

    if (doesUserExists) throw new BadRequestException('Email already in use!');

    const hashedPassword = await this.helperService.hashPassword(
      registerDto.password,
    );

    if (!hashedPassword) {
      this.logger.error('Failed to hash password due to: %s', hashedPassword);
      throw new InternalServerErrorException('Something went wrong!');
    }

    const stripeCustomer = await this.stripeService.createCustomer({
      email: registerDto.email,
      name: registerDto.name,
    });

    if (!stripeCustomer) {
      this.logger.error(
        'Failed to create a new customer due to: %s',
        stripeCustomer,
      );
      throw new UnprocessableEntityException('Something went wrong!');
    }

    const newUser = await this.userRepository.save({
      name: registerDto.name,
      email: registerDto.email,
      password: hashedPassword,
      stripeCustomerId: stripeCustomer.id,
    });

    if (!newUser) {
      this.logger.error('Failed to create a new user due to: %s', newUser);
      throw new UnprocessableEntityException('Something went wrong!');
    }

    return {
      message: 'Registration successful! Please login to continue.',
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.userRepository.findOne({
      where: {
        email: loginDto.email,
      },
      select: ['id', 'email', 'name', 'createdAt', 'authTokens', 'password'],
    });

    if (!user) throw new UnauthorizedException('Invalid credentials!');

    const isPasswordValid = await this.helperService.verifyPassword(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid)
      throw new UnauthorizedException('Invalid credentials!');

    const tokens = await this.generateTokens(user.id, user.email);

    if (!user.authTokens) {
      user.authTokens = [];
    }
    user.authTokens.push(tokens.refreshToken);
    await this.userRepository.save(user);

    return {
      message: 'Login successful!',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
        },
        ...tokens,
      },
    };
  }

  async logout(user: Partial<User>) {
    if (!user.id) {
      return {
        message: 'Logout successful!',
      };
    }

    const userToBeLoggedOut = await this.userRepository.findOne({
      where: { id: user.id },
      select: ['id', 'email', 'name', 'createdAt', 'authTokens', 'password'],
    });

    if (!userToBeLoggedOut) {
      throw new UnauthorizedException('Invalid refresh token!');
    }

    if (userToBeLoggedOut.authTokens) {
      userToBeLoggedOut.authTokens = userToBeLoggedOut.authTokens = [];
      await this.userRepository.save(userToBeLoggedOut);
    }

    return {
      message: 'Logout successful!',
    };
  }

  async refresh(dto: RefreshTokenDto) {
    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(dto.refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch (error) {
      this.logger.error('Failed to verify refresh token due to: %s', error);
      throw new UnauthorizedException('Invalid or expired refresh token!');
    }

    const user = await this.userRepository.findOne({
      where: { id: payload.sub },
      select: ['id', 'email', 'name', 'createdAt', 'authTokens', 'password'],
    });

    if (!user || !user.authTokens || user.authTokens.length === 0) {
      throw new UnauthorizedException('Access denied!');
    }

    const tokenExists = user.authTokens.includes(dto.refreshToken);

    if (!tokenExists) {
      user.authTokens = [];
      await this.userRepository.save(user);
      throw new UnauthorizedException('Invalid refresh token!');
    }

    const tokens = await this.generateTokens(user.id, user.email);

    user.authTokens = user.authTokens.filter(
      (token) => token !== dto.refreshToken,
    );
    user.authTokens.push(tokens.refreshToken);
    await this.userRepository.save(user);

    return {
      message: 'Tokens refreshed successfully!',
      data: {
        ...tokens,
      },
    };
  }

  private async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.getOrThrow('JWT_ACCESS_EXPIRATION'),
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.getOrThrow('JWT_REFRESH_EXPIRATION'),
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }
}
