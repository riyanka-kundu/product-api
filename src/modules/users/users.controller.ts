import {
  Body,
  Controller,
  Get,
  Patch,
  UploadedFiles,
  UseInterceptors,
  Version,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { CONSTANTS } from '@/common/constants';
import { LoginUser } from '@/common/decorator/login-user.decorator';
import { SingleFileInterceptor } from '@/common/interceptor/file.interceptor';
import { UpdateUserDto } from '@/modules/users/dto/update-user.dto';
import { User } from '@/modules/users/entities/user.entity';
import { UsersService } from '@/modules/users/users.service';

@Controller('users')
@ApiTags('Users')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Version('1')
  @Get('my-profile')
  @ApiOperation({ summary: 'Get my profile' })
  profile(@LoginUser() user: Partial<User>) {
    return this.usersService.getProfile(user);
  }

  @Version('1')
  @Patch('profile')
  @ApiOperation({ summary: 'Update my profile' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    SingleFileInterceptor(CONSTANTS.PROFILE_PICTURE_DIR, 'profilePicture'),
  )
  updateProfile(
    @Body() updateUserDto: UpdateUserDto,
    @LoginUser() user: Partial<User>,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.usersService.updateProfile({ updateUserDto, user, files });
  }
}
