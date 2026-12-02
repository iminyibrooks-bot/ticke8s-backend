import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private orders: OrdersService) {}

  @Post()
  create(@Req() req: any, @Body() dto: CreateOrderDto) {
    return this.orders.create(req.user.sub, dto);
  }

  @Get('mine')
  mine(@Req() req: any) {
    return this.orders.findMine(req.user.sub);
  }

  @Post(':id/pay')
  pay(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.orders.pay(req.user.sub, id);
  }

  @Post(':id/cancel')
  cancel(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.orders.cancel(req.user.sub, id);
  }
}
