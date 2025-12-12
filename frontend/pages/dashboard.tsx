import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import api from '@/lib/api';
import { useAuthStore, useTaskStore, Task } from '@/lib/store';
import { CreateTaskForm } from '@/components/CreateTaskForm';
import { TaskList } from '@/components/TaskList';

export default function Dashboard() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const tasks = useTaskStore((state) => state.tasks);
  const setTasks = useTaskStore((state) => state.setTasks);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check if user is authenticated
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    // Load tasks
    loadTasks();
  }, [router]);

  const loadTasks = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.getTasks();
      setTasks(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load tasks');
      if (err.response?.status === 401) {
        router.push('/login');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    api.logout();
    logout();
    router.push('/login');
  };

  if (!isAuthenticated && typeof window !== 'undefined') {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-3xl font-bold text-gray-800">Task Manager</h1>
          <div className="flex items-center gap-4">
            {user && (
              <>
                <span className="text-gray-600">{user.email}</span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-lg">
            {error}
            <button
              onClick={loadTasks}
              className="ml-4 underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Create Task Form */}
          <div className="lg:col-span-1">
            <CreateTaskForm onTaskCreated={loadTasks} />
          </div>

          {/* Task List */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-800">
                  Your Tasks ({tasks.length})
                </h2>
              </div>
              {isLoading ? (
                <div className="p-8 text-center text-gray-500">
                  Loading tasks...
                </div>
              ) : (
                <div className="p-4">
                  <TaskList tasks={tasks} onTasksChange={loadTasks} />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
