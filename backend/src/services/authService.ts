import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt';
import { BadRequestError, ConflictError, UnauthorizedError } from '../errors/AppError';
import { UserRepository } from '../repositories/userRepository';
import { AuthPayload, SafeUser, User } from '../types';

export interface AuthResult {
  user: SafeUser;
  token: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export class AuthService {
  constructor(private readonly userRepository: UserRepository) {}

  async register(name: string, email: string, password: string): Promise<AuthResult> {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      throw new BadRequestError('Name is required');
    }
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      throw new BadRequestError('A valid email address is required');
    }
    if (!password || typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = this.userRepository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepository.create(name.trim(), normalizedEmail, passwordHash, 'user');
    return this.buildAuthResult(user);
  }

  async login(email: string, password: string): Promise<AuthResult> {
    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      throw new BadRequestError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  private buildAuthResult(user: User): AuthResult {
    const secret = getJwtSecret();
    const payload: AuthPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, secret, { expiresIn: '24h' });
    const safeUser: SafeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    return { user: safeUser, token };
  }
}
