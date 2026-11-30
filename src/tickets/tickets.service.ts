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
    // Atomic: only flips the ticket if it is still VALID
    const result = await this.prisma.ticket.updateMany({
      where: { code, status: 'VALID' },
      data: { status: 'USED' },
    });

    if (result.count === 0) {
      const ticket = await this.prisma.ticket.findUnique({ where: { code } });
      if (!ticket) throw new NotFoundException('Ticket not found');
      throw new ConflictException('Ticket already used');
    }

    return this.prisma.ticket.findUnique({
      where: { code },
      include: { ticketType: { include: { event: true } } },
    });
  }
}
