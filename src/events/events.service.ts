import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';

@Injectable()
export class EventsService {
  constructor(private prisma: PrismaService) {}

  create(dto: CreateEventDto) {
    return this.prisma.event.create({
      data: { ...dto, date: new Date(dto.date) },
    });
  }

  findAll() {
    return this.prisma.event.findMany({
      orderBy: { date: 'asc' },
      include: { ticketTypes: true },
    });
  }

  async findOne(id: number) {
    const event = await this.prisma.event.findUnique({
      where: { id },
      include: {
        ticketTypes: {
          include: {
            seats: {
              orderBy: [{ row: 'asc' }, { number: 'asc' }],
              select: {
                id: true,
                row: true,
                number: true,
                ticket: { select: { id: true } },
              },
            },
          },
        },
      },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async addTicketType(eventId: number, dto: CreateTicketTypeDto) {
    await this.findOne(eventId);
    return this.prisma.$transaction(async (tx) => {
      const type = await tx.ticketType.create({
        data: { eventId, name: dto.name, price: dto.price },
      });
      const seats: { ticketTypeId: number; row: string; number: number }[] = [];
      for (let r = 0; r < dto.rows; r++) {
        for (let n = 1; n <= dto.seatsPerRow; n++) {
          seats.push({
            ticketTypeId: type.id,
            row: String.fromCharCode(65 + r),
            number: n,
          });
        }
      }
      await tx.seat.createMany({ data: seats });
      return { ...type, seatCount: seats.length };
    });
  }
}
