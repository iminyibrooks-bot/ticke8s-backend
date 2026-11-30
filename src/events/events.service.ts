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
      include: { ticketTypes: true },
    });
    if (!event) throw new NotFoundException('Event not found');
    return event;
  }

  async addTicketType(eventId: number, dto: CreateTicketTypeDto) {
    await this.findOne(eventId);
    return this.prisma.ticketType.create({
      data: { ...dto, eventId },
    });
  }
}
