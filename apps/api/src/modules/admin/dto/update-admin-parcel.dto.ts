import { PartialType } from '@nestjs/swagger';
import { CreateAdminParcelDto } from './create-admin-parcel.dto';

export class UpdateAdminParcelDto extends PartialType(CreateAdminParcelDto) {}
