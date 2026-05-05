import type { UserRole } from '../entities/user-role.type';
import { UserEntity } from '../entities/user.entity';

export interface CreateUserRepositoryDto {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface UpdateUserRepositoryDto {
  name?: string;
  email?: string;
  role?: UserRole;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
  findAll(): Promise<UserEntity[]>;
  create(data: CreateUserRepositoryDto): Promise<UserEntity>;
  update(id: string, data: UpdateUserRepositoryDto): Promise<UserEntity | null>;
  delete(id: string): Promise<boolean>;
}
