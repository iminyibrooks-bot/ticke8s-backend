import { IsInt, IsString, Max, Min } from 'class-validator';

export class CreateTicketTypeDto {
  @IsString()
  name: string;

  @IsInt()
  @Min(0)
  price: number;

  @IsInt()
  @Min(1)
  @Max(26)
  rows: number;

  @IsInt()
  @Min(1)
  @Max(50)
  seatsPerRow: number;
}
