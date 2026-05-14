import { UseGuards } from '@nestjs/common';
import { Args, Context, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuthService } from './auth.service';
import { User } from 'src/users/entities/user.entity';
import { RegisterInput } from './dto/register.input';
import { Response } from 'express';
import { LoginInput } from './dto/login.input';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => User)
  async register(
    @Args('input') input: RegisterInput,
    @Context() ctx: { res: Response },
  ): Promise<User> {
    const user = await this.authService.register(
      input.email,
      input.name,
      input.password,
    );

    const token = this.authService.signToken(user.id);

    this.setTokenCookie(ctx.res, token);
    return user;
  }

  @Mutation(() => User)
  async login(
    @Args('input') input: LoginInput,
    @Context() ctx: { res: Response },
  ): Promise<User> {
    const user = await this.authService.login(input.email, input.password);
    const token = this.authService.signToken(user.id);
    this.setTokenCookie(ctx.res, token);
    return user;
  }

  @Mutation(() => Boolean)
  logout(@Context() ctx: { res: Response }): boolean {
    ctx.res.clearCookie('token');
    return true;
  }

  @Query(() => User)
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: User): User {
    return user;
  }

  private setTokenCookie(res: Response, token: string) {
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }
}
