import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt } from 'class-validator';

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsInt({ each: true })
  seatIds: number[];
}
