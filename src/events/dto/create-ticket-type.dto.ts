import { IsInt, IsString, Min } from 'class-validator';

export class CreateTicketTypeDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  price: number;

  @IsInt()
  @Min(1)
  quantity: number;
}
