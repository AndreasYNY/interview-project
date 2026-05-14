import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from 'src/users/entities/user.entity';
import { Repository } from 'typeorm';
import { hash, compare } from 'bcrypt';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(email: string, name: string, password: string): Promise<User> {
    const existing = await this.userRepo.findOneBy({ email });
    if (existing) throw new ConflictException('Email already in use!');

    const passwordHash = await hash(password, 12);
    const user = this.userRepo.create({ email, name, passwordHash });
    return this.userRepo.save(user);
  }

  async login(email: string, password: string): Promise<User> {
    const user = await this.userRepo.findOneBy({ email });
    if (!user) throw new UnauthorizedException('Invalid Credentails');

    const valid = await compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid Credentails');

    return user;
  }

  signToken(userId: string): string {
    return this.jwtService.sign({ sub: userId });
  }
}
