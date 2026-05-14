import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Request } from 'express';
import { User } from 'src/users/entities/user.entity';

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => {
    if (ctx.getType() === 'http') {
      return ctx.switchToHttp().getRequest<Request & { user: User }>().user;
    }

    const gqlCtx = GqlExecutionContext.create(ctx);
    const request = gqlCtx.getContext<{ req: Request & { user: User } }>().req;
    return request.user;
  },
);
