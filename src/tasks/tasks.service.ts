import {
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { Role } from "../common/roles";
import { PrismaService } from "../prisma/prisma.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTaskDto, userId: number) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        userId,
      },
    });

    this.logger.log(`Task created: ${task.id}`);
    return task;
  }

  findAll(user: any) {
    if (user.role === Role.ADMIN) {
      return this.findAllForAdmin();
    }

    return this.prisma.task.findMany({
      where: { userId: user.id },
      orderBy: { id: "asc" },
    });
  }

  findAllForAdmin() {
    return this.prisma.task.findMany({
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: { id: "asc" },
    });
  }

  async findOne(id: number, user: any) {
    const task = await this.prisma.task.findUnique({
      where: { id },
    });

    if (!task) {
      throw new NotFoundException("Task not found");
    }

    this.checkAccess(task.userId, user);
    return task;
  }

  async update(id: number, dto: UpdateTaskDto, user: any) {
    const task = await this.findOne(id, user);

    return this.prisma.task.update({
      where: { id: task.id },
      data: dto,
    });
  }

  async remove(id: number, user: any) {
    const task = await this.findOne(id, user);

    await this.prisma.task.delete({
      where: { id: task.id },
    });

    this.logger.log(`Task deleted: ${task.id}`);

    return { message: "Task deleted" };
  }

  private checkAccess(taskUserId: number, user: any) {
    if (user.role !== Role.ADMIN && taskUserId !== user.id) {
      throw new ForbiddenException("You can work only with your own tasks");
    }
  }
}
