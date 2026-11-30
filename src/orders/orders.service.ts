import {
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
    return this.prisma.$transaction(async (tx) => {
      const type = await tx.ticketType.findUnique({
        where: { id: dto.ticketTypeId },
      });
      if (!type) throw new NotFoundException('Ticket type not found');

      // Atomic reserve: only succeeds if enough tickets are still left
      const reserved = await tx.ticketType.updateMany({
        where: { id: type.id, sold: { lte: type.quantity - dto.quantity } },
        data: { sold: { increment: dto.quantity } },
      });
      if (reserved.count === 0) {
        throw new ConflictException('Not enough tickets left');
      }

      return tx.order.create({
        data: {
          userId,
          total: type.price * dto.quantity,
          tickets: {
            create: Array.from({ length: dto.quantity }, () => ({
              ticketTypeId: type.id,
            })),
          },
        },
        include: { tickets: true },
      });
    });
  }

  findMine(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        tickets: { include: { ticketType: { include: { event: true } } } },
      },
    });
  }
}
