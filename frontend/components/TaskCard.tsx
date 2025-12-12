import React, { useState } from 'react';
import { Task } from '@/lib/store';
import api from '@/lib/api';
import { useTaskStore } from '@/lib/store';

interface TaskCardProps {
  task: Task;
  isDragging?: boolean;
  onDelete: (id: string) => Promise<void>;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, isDragging, onDelete }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || '');
  const updateTask = useTaskStore((state) => state.updateTask);
  const deleteTaskFromStore = useTaskStore((state) => state.deleteTask);

  const handleDeleteClick = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      setIsDeleting(true);
      try {
        await onDelete(task.id);
        deleteTaskFromStore(task.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleSaveEdit = async () => {
    try {
      const response = await api.updateTask(
        task.id,
        editTitle,
        editDescription,
      );
      updateTask(task.id, {
        title: editTitle,
        description: editDescription,
      });
      setIsEditing(false);
    } catch (err) {
      alert('Failed to update task');
    }
  };

  if (isEditing) {
    return (
      <div className="p-4 bg-gray-50 rounded-md border border-gray-200">
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          className="w-full px-2 py-1 mb-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <textarea
          value={editDescription}
          onChange={(e) => setEditDescription(e.target.value)}
          rows={2}
          className="w-full px-2 py-1 mb-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex gap-2">
          <button
            onClick={handleSaveEdit}
            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
          >
            Save
          </button>
          <button
            onClick={() => setIsEditing(false)}
            className="px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500 text-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`p-4 bg-white rounded-md border-l-4 border-l-blue-500 shadow transition ${
        isDragging ? 'opacity-50 rotate-2' : ''
      }`}
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-gray-800">{task.title}</h3>
        <div className="flex gap-1">
          <button
            onClick={() => setIsEditing(true)}
            className="px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-xs"
          >
            Edit
          </button>
          <button
            onClick={handleDeleteClick}
            disabled={isDeleting}
            className="px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-xs disabled:bg-gray-400"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
      {task.description && (
        <p className="text-gray-600 text-sm mb-2">{task.description}</p>
      )}
      <div className="flex justify-between items-center">
        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
          {task.status}
        </span>
        <span className="text-xs text-gray-500">
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
};
