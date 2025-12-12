import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  DropResult,
} from 'react-beautiful-dnd';
import { Task, useTaskStore } from '@/lib/store';
import { TaskCard } from './TaskCard';
import api from '@/lib/api';

interface TaskListProps {
  tasks: Task[];
  onTasksChange: () => void;
}

export const TaskList: React.FC<TaskListProps> = ({ tasks, onTasksChange }) => {
  const [isBrowser, setIsBrowser] = useState(false);
  const [optimisticTasks, setOptimisticTasks] = useState<Task[]>([]);
  const updateTask = useTaskStore((state) => state.updateTask);
  const reorderTask = useTaskStore((state) => state.reorderTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);

  useEffect(() => {
    setIsBrowser(true);
  }, []);

  // Ensure tasks are sorted by position
  const sortedTasks = useMemo(
    () => [...tasks].sort((a, b) => a.position - b.position),
    [tasks],
  );

  useEffect(() => {
    setOptimisticTasks(sortedTasks);
  }, [sortedTasks]);

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.index === destination.index) return;

    const taskToMove = optimisticTasks[source.index];

    if (!taskToMove || `task-${taskToMove.id}` !== draggableId) return;

    // Optimistic update: reorder locally first
    const newTasks = Array.from(optimisticTasks);
    const [removed] = newTasks.splice(source.index, 1);
    newTasks.splice(destination.index, 0, removed);
    setOptimisticTasks(newTasks);

    // Send to backend
    try {
      await api.reorderTask(
        taskToMove.id,
        source.index,
        destination.index,
      );
      onTasksChange();
    } catch (error) {
      console.error('Failed to reorder task:', error);
      // Revert optimistic update on error
      setOptimisticTasks(sortedTasks);
      alert('Failed to reorder task. Please try again.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    await api.deleteTask(id);
  };

  if (!isBrowser) {
    return (
      <div className="min-h-96 p-4 rounded-lg bg-gray-50">
        {sortedTasks.map((task) => (
          <div key={task.id} className="mb-3">
            <TaskCard task={task} onDelete={handleDeleteTask} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="tasks" type="TASK">
        {(provided, snapshot) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className={`min-h-96 p-4 rounded-lg transition ${
              snapshot.isDraggingOver ? 'bg-blue-50' : 'bg-gray-50'
            }`}
          >
            {optimisticTasks.length === 0 ? (
              <div className="text-center text-gray-500 py-12">
                <p>No tasks yet. Create one to get started!</p>
              </div>
            ) : (
              optimisticTasks.map((task, index) => (
                <Draggable
                  key={`task-${task.id}`}
                  draggableId={`task-${task.id}`}
                  index={index}
                >
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      {...provided.dragHandleProps}
                      className="mb-3"
                    >
                      <TaskCard
                        task={task}
                        isDragging={snapshot.isDragging}
                        onDelete={handleDeleteTask}
                      />
                    </div>
                  )}
                </Draggable>
              ))
            )}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
};
