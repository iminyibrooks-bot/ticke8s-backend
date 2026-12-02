import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  create(userId: number, dto: CreateOrderDto) {
    const seatIds = [...new Set(dto.seatIds)];
    return this.prisma.$transaction(async (tx) => {
      const seats = await tx.seat.findMany({
        where: { id: { in: seatIds } },
        include: { ticketType: { include: { event: true } } },
      });
      if (seats.length !== seatIds.length) {
        throw new NotFoundException('Some seats do not exist');
      }
      const eventIds = new Set(seats.map((s) => s.ticketType.eventId));
      if (eventIds.size !== 1) {
        throw new BadRequestException('Seats must be from one event');
      }
      if (seats[0].ticketType.event.date < new Date()) {
        throw new BadRequestException('This event has already happened');
      }

      const taken = await tx.ticket.count({
        where: { seatId: { in: seatIds } },
      });
      if (taken > 0) {
        throw new ConflictException('One or more seats are already taken');
      }

      const total = seats.reduce((sum, s) => sum + s.ticketType.price, 0);
      try {
        return await tx.order.create({
          data: {
            userId,
            total,
            tickets: { create: seatIds.map((seatId) => ({ seatId })) },
          },
          include: { tickets: true },
        });
      } catch (e) {
        // Safety net: the unique seatId blocks two buyers racing for a seat
        if ((e as { code?: string }).code === 'P2002') {
          throw new ConflictException('One or more seats were just taken');
        }
        throw e;
      }
    });
  }

  async pay(userId: number, orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.userId !== userId) {
      throw new NotFoundException('Order not found');
    }
    if (order.status === 'PAID') throw new ConflictException('Already paid');
    if (order.status === 'CANCELLED') {
      throw new BadRequestException('Order was cancelled');
    }

    // DEMO ONLY: fake processing delay, no real money involved
    await new Promise((resolve) => setTimeout(resolve, 2000));

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'PAID' },
    });
  }

  async cancel(userId: number, orderId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });
    if (!order || order.userId !== userId) {
      throw new NotFoundException('Order not found');
    }
    if (order.status !== 'PENDING') {
      throw new BadRequestException('Only unpaid orders can be cancelled');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.ticket.deleteMany({ where: { orderId } });
      return tx.order.update({
        where: { id: orderId },
        data: { status: 'CANCELLED' },
      });
    });
  }

  findMine(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        tickets: {
          include: {
            seat: { include: { ticketType: { include: { event: true } } } },
          },
        },
      },
    });
  }
}
