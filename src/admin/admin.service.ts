import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async stats() {
    const [events, seats, seatsTaken, scanned, paidOrders, pendingOrders, revenue] =
      await Promise.all([
        this.prisma.event.count(),
        this.prisma.seat.count(),
        this.prisma.ticket.count(),
        this.prisma.ticket.count({ where: { status: 'USED' } }),
        this.prisma.order.count({ where: { status: 'PAID' } }),
        this.prisma.order.count({ where: { status: 'PENDING' } }),
        this.prisma.order.aggregate({
          _sum: { total: true },
          where: { status: 'PAID' },
        }),
      ]);

    return {
      events,
      seats,
      seatsTaken,
      scanned,
      paidOrders,
      pendingOrders,
      revenue: revenue._sum.total ?? 0,
    };
  }
}
