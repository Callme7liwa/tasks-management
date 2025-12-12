import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ReorderTaskDto } from './dto/reorder-task.dto';

interface AuthRequest extends Request {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('tasks')
@UseGuards(AuthGuard('jwt'))
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  async createTask(@Request() req: AuthRequest, @Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.createTask(req.user.userId, createTaskDto);
  }

  @Get()
  async getTasks(@Request() req: AuthRequest) {
    return this.tasksService.getTasks(req.user.userId);
  }

  @Get(':id')
  async getTaskById(@Request() req: AuthRequest, @Param('id') id: string) {
    return this.tasksService.getTaskById(req.user.userId, id);
  }

  @Put(':id')
  async updateTask(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(req.user.userId, id, updateTaskDto);
  }

  @Delete(':id')
  async deleteTask(@Request() req: AuthRequest, @Param('id') id: string) {
    return this.tasksService.deleteTask(req.user.userId, id);
  }

  @Post('reorder/:id')
  async reorderTask(
    @Request() req: AuthRequest,
    @Param('id') id: string,
    @Body() reorderDto: Omit<ReorderTaskDto, 'taskId'>,
  ) {
    return this.tasksService.reorderTask(req.user.userId, {
      taskId: id,
      ...reorderDto,
    });
  }
}
