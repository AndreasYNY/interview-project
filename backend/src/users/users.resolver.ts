import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { CreateUserInput } from './dto/create-user.input';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

// Resolver = GraphQL controller. It translates GraphQL operations into service calls.
@Resolver(() => User)
export class UsersResolver {
  // Nest injects UsersService because UsersService is listed in UsersModule.providers.
  constructor(private readonly usersService: UsersService) {}

  // GraphQL:
  // query { users { id email name } }
  @Query(() => [User], { name: 'users' })
  findAll(): Promise<User[]> {
    return this.usersService.findAll();
  }

  // GraphQL:
  // query { user(id: "uuid-here") { id email name } }
  @Query(() => User, { name: 'user' })
  findOne(@Args('id', { type: () => ID }) id: string): Promise<User> {
    return this.usersService.findOne(id);
  }

  // GraphQL:
  // mutation {
  //   createUser(input: { email: "a@example.com", name: "Andrew" }) { id email name }
  // }
  @Mutation(() => User)
  createUser(@Args('input') input: CreateUserInput): Promise<User> {
    return this.usersService.create(input);
  }
}
