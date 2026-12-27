import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';

export class AddressFieldsDto {
  @ApiProperty({ example: 'Южно-Сахалинск' })
  @IsString()
  @Length(1, 100)
  locality: string;

  @ApiProperty({ example: 'Ленина' })
  @IsString()
  @Length(1, 200)
  street: string;

  @ApiProperty({ example: '1' })
  @IsString()
  @Length(1, 50)
  house: string;

  @ApiPropertyOptional({ example: '10' })
  @IsOptional()
  @IsString()
  @Length(0, 50)
  apartment: string = '';

  @ApiPropertyOptional({ example: '2' })
  @IsOptional()
  @IsString()
  @Length(0, 50)
  entrance: string = '';

  @ApiPropertyOptional({ example: '3' })
  @IsOptional()
  @IsString()
  @Length(0, 50)
  floor: string = '';
}

export class AddressInputDto extends AddressFieldsDto {
  @ApiPropertyOptional({ description: 'Existing address id for update' })
  @IsOptional()
  @IsUUID('4')
  id?: string;

  @ApiProperty({ example: 'Дом' })
  @IsString()
  @Length(1, 100)
  title: string;
}

export class AddressViewModel extends AddressFieldsDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  updatedAt: string;
}

export class ProfileInputModel {
  @ApiPropertyOptional({ example: 'Гавриил', description: 'Имя пользователя' })
  @IsOptional()
  @IsString()
  @Length(1, 50)
  name?: string;

  @ApiPropertyOptional({ example: 'example@gmail.com', description: 'Email пользователя' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'ул. Ленина, д. 1', description: 'Legacy plain address field' })
  @IsOptional()
  @IsString()
  @Length(0, 200)
  address?: string;

  @ApiPropertyOptional({ type: [AddressInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AddressInputDto)
  addresses?: AddressInputDto[];

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsUUID('4')
  defaultAddressId?: string | null;

  @ApiPropertyOptional({ nullable: true, type: String })
  @IsOptional()
  @IsUUID('4')
  lastUsedAddressId?: string | null;
}

export class ProfileViewModel {
  @ApiProperty({ type: String })
  id: string;

  @ApiProperty({ example: 'Гавриил', nullable: true, type: String })
  name: string | null;

  @ApiProperty({ example: 'example@gmail.com', nullable: true, type: String })
  email: string | null;

  @ApiProperty({ example: '+74232497777', description: 'Phone number' })
  phone: string;

  @ApiProperty({ example: 'ул. Ленина, д. 1', nullable: true, type: String, description: 'Legacy plain address field' })
  address: string | null;

  @ApiProperty({ type: [AddressViewModel] })
  addresses: AddressViewModel[];

  @ApiProperty({ nullable: true, type: String })
  defaultAddressId: string | null;

  @ApiProperty({ nullable: true, type: String })
  lastUsedAddressId: string | null;
}

export class ProfileResponse {
  @ApiProperty({ type: ProfileViewModel })
  profile: ProfileViewModel;
}

export class DeleteAccountResponse {
  @ApiProperty({ example: true })
  deleted: boolean;
}
