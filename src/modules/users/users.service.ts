import { CONSTANTS } from '@/common/constants';
import { UpdateUserDto } from '@/modules/users/dto/update-user.dto';
import { User } from '@/modules/users/entities/user.entity';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}
  async getProfile(user: Partial<User>) {
    const currentUser = await this.userRepository.findOne({
      where: {
        id: user.id,
      },
      select: [
        'id',
        'email',
        'name',
        'profilePicture',
        'createdAt',
        'updatedAt',
      ],
    });
    if (!currentUser) throw new NotFoundException('User not found!');
    return {
      message: 'Profile retrieved successfully!',
      data: {
        user: currentUser,
      },
    };
  }

  async updateProfile({
    updateUserDto,
    user,
    files,
  }: {
    updateUserDto: UpdateUserDto;
    user: Partial<User>;
    files?: Express.Multer.File[];
  }) {
    if (files?.length) {
      for (const file of files) {
        if (!updateUserDto[file.fieldname]) {
          updateUserDto[file.fieldname] = '';
        }

        updateUserDto[file.fieldname] =
          `${this.configService.getOrThrow<string>('BACKEND_URL')}/uploads/${CONSTANTS.PROFILE_PICTURE_DIR}/${file.filename}`;
      }
    }

    const currentUser = await this.userRepository.findOne({
      where: {
        id: user.id,
      },
    });

    if (!currentUser) throw new NotFoundException('User not found!');

    const res = await this.userRepository.update(
      { id: user.id },
      {
        name: updateUserDto.name ?? currentUser.name,
        profilePicture:
          updateUserDto.profilePicture ?? currentUser.profilePicture,
      },
    );

    if (res.affected === 0)
      throw new NotFoundException('Failed to update user!');

    const updatedUser = await this.userRepository.findOne({
      where: {
        id: user.id,
      },
      select: [
        'id',
        'email',
        'name',
        'profilePicture',
        'createdAt',
        'updatedAt',
      ],
    });

    if (!updatedUser) throw new NotFoundException('Failed to update user!');

    return {
      message: 'User updated successfully!',
      data: updatedUser,
    };
  }
}
