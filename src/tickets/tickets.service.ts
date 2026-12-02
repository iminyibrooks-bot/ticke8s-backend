import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async validate(code: string) {
    // Atomic: only flips a VALID ticket whose order is PAID
    const result = await this.prisma.ticket.updateMany({
      where: { code, status: 'VALID', order: { status: 'PAID' } },
      data: { status: 'USED' },
    });

    if (result.count === 0) {
      const ticket = await this.prisma.ticket.findUnique({
        where: { code },
        include: { order: true },
      });
      if (!ticket) throw new NotFoundException('Ticket not found');
      if (ticket.order.status !== 'PAID') {
        throw new ConflictException('Order not paid');
      }
      throw new ConflictException('Ticket already used');
    }

    return this.prisma.ticket.findUnique({
      where: { code },
      include: {
        seat: { include: { ticketType: { include: { event: true } } } },
      },
    });
  }
}
