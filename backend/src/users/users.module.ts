import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersResolver } from './users.resolver';
import { UsersService } from './users.service';

// A Nest module is the feature boundary. Put the files that belong to one
// business area here, then import this module from AppModule.
@Module({
  // TypeOrmModule.forFeature makes Repository<User> injectable inside this module.
  imports: [TypeOrmModule.forFeature([User])],
  // Providers are classes Nest creates and wires together through constructors.
  providers: [UsersResolver, UsersService],
  exports: [UsersService],
})
export class UsersModule {}
