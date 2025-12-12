/**
 * SMART REORDERING STRATEGY
 *
 * Instead of updating every task position on each reorder (O(n) updates),
 * we use a fractional positioning system:
 *
 * - Each task has a "position" field (Float in DB)
 * - Positions are spaced out (e.g., 1.0, 2.0, 3.0, etc.)
 * - When moving a task between two tasks, we calculate a midpoint
 * - Example: Moving between position 1.0 and 2.0 → new position = 1.5
 *
 * Benefits:
 * 1. Only 1 row is updated per reorder operation (O(1) instead of O(n))
 * 2. No need to recompute all positions
 * 3. Works well for drag-and-drop scenarios
 * 4. Minimal database writes
 *
 * Trade-off:
 * - Eventually, positions might become very granular (1.00001, 1.00002, etc.)
 * - Solution: Periodic background job to renormalize positions (not implemented in MVP)
 */

import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { ReorderTaskDto } from './dto/reorder-task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async createTask(userId: string, createTaskDto: CreateTaskDto) {
    // Get the highest position
    const lastTask = await this.prisma.task.findFirst({
      where: { userId },
      orderBy: { position: 'desc' },
    });

    const newPosition = (lastTask?.position ?? 0) + 1;

    return this.prisma.task.create({
      data: {
        ...createTaskDto,
        userId,
        position: newPosition,
      },
    });
  }

  async getTasks(userId: string) {
    return this.prisma.task.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
    });
  }

  async getTaskById(userId: string, taskId: string) {
    const task = await this.prisma.task.findUnique({
      where: { id: taskId },
    });

    if (!task || task.userId !== userId) {
      throw new BadRequestException('Task not found');
    }

    return task;
  }

  async updateTask(userId: string, taskId: string, updateTaskDto: UpdateTaskDto) {
    const task = await this.getTaskById(userId, taskId);

    return this.prisma.task.update({
      where: { id: task.id },
      data: updateTaskDto,
    });
  }

  async deleteTask(userId: string, taskId: string) {
    const task = await this.getTaskById(userId, taskId);

    return this.prisma.task.delete({
      where: { id: task.id },
    });
  }

  async reorderTask(userId: string, reorderDto: ReorderTaskDto) {
    const { taskId, sourceIndex, destinationIndex } = reorderDto;

    // Fetch the task to move
    const taskToMove = await this.getTaskById(userId, taskId);

    // Fetch all tasks ordered by position
    const allTasks = await this.prisma.task.findMany({
      where: { userId },
      orderBy: { position: 'asc' },
    });

    // Remove the task from the list
    const tasksWithoutMoved = allTasks.filter((t) => t.id !== taskId);

    // Calculate new position
    let newPosition: number;

    if (destinationIndex === 0) {
      // Moving to the start
      const firstTask = tasksWithoutMoved[0];
      newPosition = firstTask ? firstTask.position / 2 : 1;
    } else if (destinationIndex >= tasksWithoutMoved.length) {
      // Moving to the end
      const lastTask = tasksWithoutMoved[tasksWithoutMoved.length - 1];
      newPosition = (lastTask?.position ?? 0) + 1;
    } else {
      // Moving between tasks
      const prevTask = tasksWithoutMoved[destinationIndex - 1];
      const nextTask = tasksWithoutMoved[destinationIndex];
      newPosition = (prevTask.position + nextTask.position) / 2;
    }

    // Update only the moved task
    return this.prisma.task.update({
      where: { id: taskId },
      data: { position: newPosition },
    });
  }
}
