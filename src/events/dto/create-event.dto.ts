import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateEventDto {
  @IsString()
  title: string;

  @IsString()
  venue: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsDateString()
  date: string;
}
