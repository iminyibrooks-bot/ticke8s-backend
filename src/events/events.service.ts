import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { CreateTicketTypeDto } from './dto/create-ticket-type.dto';
import { UpdateTicketTypeDto } from './dto/update-ticket-type.dto';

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

  async update(id: number, dto: UpdateEventDto) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');
    return this.prisma.event.update({
      where: { id },
      data: { ...dto, date: dto.date ? new Date(dto.date) : undefined },
    });
  }

  async remove(id: number) {
    const event = await this.prisma.event.findUnique({ where: { id } });
    if (!event) throw new NotFoundException('Event not found');
    const sold = await this.prisma.ticket.count({
      where: { seat: { ticketType: { eventId: id } } },
    });
    if (sold > 0) {
      throw new ConflictException('Tickets already sold, cannot delete event');
    }
    await this.prisma.event.delete({ where: { id } });
    return { deleted: true };
  }

  async updateTicketType(id: number, dto: UpdateTicketTypeDto) {
    const type = await this.prisma.ticketType.findUnique({ where: { id } });
    if (!type) throw new NotFoundException('Section not found');
    return this.prisma.ticketType.update({ where: { id }, data: dto });
  }

  async removeTicketType(id: number) {
    const type = await this.prisma.ticketType.findUnique({ where: { id } });
    if (!type) throw new NotFoundException('Section not found');
    const sold = await this.prisma.ticket.count({
      where: { seat: { ticketTypeId: id } },
    });
    if (sold > 0) {
      throw new ConflictException('Seats already sold, cannot delete section');
    }
    await this.prisma.ticketType.delete({ where: { id } });
    return { deleted: true };
  }
}
