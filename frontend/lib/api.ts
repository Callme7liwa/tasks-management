import axios, { AxiosInstance } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

class ApiClient {
  private instance: AxiosInstance;

  constructor() {
    this.instance = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add interceptor to include token in requests
    this.instance.interceptors.request.use((config) => {
      const token = this.getToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle response errors
    this.instance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.removeToken();
          window.location.href = '/login';
        }
        return Promise.reject(error);
      },
    );
  }

  private getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('token');
  }

  private setToken(token: string): void {
    localStorage.setItem('token', token);
  }

  private removeToken(): void {
    localStorage.removeItem('token');
  }

  // Auth endpoints
  async register(email: string, password: string, name?: string) {
    const response = await this.instance.post('/auth/register', {
      email,
      password,
      name,
    });
    if (response.data.accessToken) {
      this.setToken(response.data.accessToken);
    }
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.instance.post('/auth/login', {
      email,
      password,
    });
    if (response.data.accessToken) {
      this.setToken(response.data.accessToken);
    }
    return response.data;
  }

  logout(): void {
    this.removeToken();
  }

  // Task endpoints
  async createTask(title: string, description?: string, status?: string) {
    return this.instance.post('/tasks', {
      title,
      description,
      status: status || 'todo',
    });
  }

  async getTasks() {
    return this.instance.get('/tasks');
  }

  async getTask(id: string) {
    return this.instance.get(`/tasks/${id}`);
  }

  async updateTask(
    id: string,
    title?: string,
    description?: string,
    status?: string,
  ) {
    return this.instance.put(`/tasks/${id}`, {
      ...(title && { title }),
      ...(description !== undefined && { description }),
      ...(status && { status }),
    });
  }

  async deleteTask(id: string) {
    return this.instance.delete(`/tasks/${id}`);
  }

  async reorderTask(id: string, sourceIndex: number, destinationIndex: number) {
    return this.instance.post(`/tasks/reorder/${id}`, {
      sourceIndex,
      destinationIndex,
    });
  }
}

export default new ApiClient();
