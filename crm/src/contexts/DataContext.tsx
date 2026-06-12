import React, { createContext, useContext, useState, useCallback } from 'react';
import { Employee, Holiday, Note, CheckInRecord, LeaveRecord, Task, WorkRecord, Role, JobFeedback, SharedFile } from '@/types';

interface DataContextType {
  employees: Employee[];
  holidays: Holiday[];
  notes: Note[];
  checkIns: CheckInRecord[];
  leaves: LeaveRecord[];
  tasks: Task[];
  workRecords: WorkRecord[];
  jobFeedbacks: JobFeedback[];
  sharedFiles: SharedFile[];
  addEmployee: (emp: Omit<Employee, 'id' | 'joinDate' | 'password'>) => Employee;
  removeEmployee: (id: string) => void;
  addHoliday: (holiday: Omit<Holiday, 'id'>) => void;
  removeHoliday: (id: string) => void;
  addNote: (note: Omit<Note, 'id' | 'createdAt'>) => void;
  addCheckIn: (record: Omit<CheckInRecord, 'id'>) => void;
  updateCheckIn: (id: string, updates: Partial<CheckInRecord>) => void;
  addLeave: (leave: Omit<LeaveRecord, 'id'>) => void;
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completedAt'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  removeTask: (id: string) => void;
  addWorkRecord: (record: Omit<WorkRecord, 'id'>) => void;
  removeWorkRecord: (id: string) => void;
  addJobFeedback: (feedback: Omit<JobFeedback, 'id' | 'createdAt'>) => void;
  addSharedFile: (file: Omit<SharedFile, 'id' | 'uploadedAt'>) => void;
  removeSharedFile: (id: string) => void;
  getEmployeesByRole: (role: Role) => Employee[];
  getTodayCheckIn: (employeeId: string) => CheckInRecord | undefined;
  getEmployeeWorkRecords: (employeeId: string, month?: number, year?: number) => WorkRecord[];
  getMonthlyWordCount: (employeeId: string, month: number, year: number) => number;
}

const DataContext = createContext<DataContextType | null>(null);

function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

function load<T>(key: string, fallback: T): T {
  const data = localStorage.getItem(key);
  if (!data) return fallback;
  try {
    return JSON.parse(data) as T;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

function save(key: string, data: any) {
  localStorage.setItem(key, JSON.stringify(data));
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [employees, setEmployees] = useState<Employee[]>(() => load('office_employees', []));
  const [holidays, setHolidays] = useState<Holiday[]>(() => load('office_holidays', []));
  const [notes, setNotes] = useState<Note[]>(() => load('office_notes', []));
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>(() => load('office_checkins', []));
  const [leaves, setLeaves] = useState<LeaveRecord[]>(() => load('office_leaves', []));
  const [tasks, setTasks] = useState<Task[]>(() => load('office_tasks', []));
  const [workRecords, setWorkRecords] = useState<WorkRecord[]>(() => load('office_work_records', []));
  const [jobFeedbacks, setJobFeedbacks] = useState<JobFeedback[]>(() => load('office_job_feedbacks', []));
  const [sharedFiles, setSharedFiles] = useState<SharedFile[]>(() => load('office_shared_files', []));

  const addEmployee = useCallback((emp: Omit<Employee, 'id' | 'joinDate' | 'password'>) => {
    const newEmp: Employee = {
      ...emp, id: crypto.randomUUID(), joinDate: new Date().toISOString().split('T')[0], password: generatePassword(),
    };
    setEmployees(prev => { const u = [...prev, newEmp]; save('office_employees', u); return u; });
    return newEmp;
  }, []);

  const removeEmployee = useCallback((id: string) => {
    setEmployees(prev => { const u = prev.filter(e => e.id !== id); save('office_employees', u); return u; });
  }, []);

  const addHoliday = useCallback((holiday: Omit<Holiday, 'id'>) => {
    const h: Holiday = { ...holiday, id: crypto.randomUUID() };
    setHolidays(prev => { const u = [...prev, h]; save('office_holidays', u); return u; });
  }, []);

  const removeHoliday = useCallback((id: string) => {
    setHolidays(prev => { const u = prev.filter(h => h.id !== id); save('office_holidays', u); return u; });
  }, []);

  const addNote = useCallback((note: Omit<Note, 'id' | 'createdAt'>) => {
    const n: Note = { ...note, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    setNotes(prev => { const u = [n, ...prev]; save('office_notes', u); return u; });
  }, []);

  const addCheckIn = useCallback((record: Omit<CheckInRecord, 'id'>) => {
    const r: CheckInRecord = { ...record, id: crypto.randomUUID() };
    setCheckIns(prev => { const u = [...prev, r]; save('office_checkins', u); return u; });
  }, []);

  const updateCheckIn = useCallback((id: string, updates: Partial<CheckInRecord>) => {
    setCheckIns(prev => { const u = prev.map(r => r.id === id ? { ...r, ...updates } : r); save('office_checkins', u); return u; });
  }, []);

  const addLeave = useCallback((leave: Omit<LeaveRecord, 'id'>) => {
    const l: LeaveRecord = { ...leave, id: crypto.randomUUID() };
    setLeaves(prev => { const u = [...prev, l]; save('office_leaves', u); return u; });
  }, []);

  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt' | 'completedAt'>) => {
    const t: Task = { ...task, id: crypto.randomUUID(), createdAt: new Date().toISOString(), completedAt: null };
    setTasks(prev => { const u = [...prev, t]; save('office_tasks', u); return u; });
  }, []);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    setTasks(prev => { const u = prev.map(t => t.id === id ? { ...t, ...updates } : t); save('office_tasks', u); return u; });
  }, []);

  const removeTask = useCallback((id: string) => {
    setTasks(prev => { const u = prev.filter(t => t.id !== id); save('office_tasks', u); return u; });
  }, []);

  const addWorkRecord = useCallback((record: Omit<WorkRecord, 'id'>) => {
    const r: WorkRecord = { ...record, id: crypto.randomUUID() };
    setWorkRecords(prev => { const u = [...prev, r]; save('office_work_records', u); return u; });
  }, []);

  const removeWorkRecord = useCallback((id: string) => {
    setWorkRecords(prev => { const u = prev.filter(r => r.id !== id); save('office_work_records', u); return u; });
  }, []);

  const addJobFeedback = useCallback((feedback: Omit<JobFeedback, 'id' | 'createdAt'>) => {
    const f: JobFeedback = { ...feedback, id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    setJobFeedbacks(prev => { const u = [f, ...prev]; save('office_job_feedbacks', u); return u; });
  }, []);

  const addSharedFile = useCallback((file: Omit<SharedFile, 'id' | 'uploadedAt'>) => {
    const f: SharedFile = { ...file, id: crypto.randomUUID(), uploadedAt: new Date().toISOString() };
    setSharedFiles(prev => { const u = [f, ...prev]; save('office_shared_files', u); return u; });
  }, []);

  const removeSharedFile = useCallback((id: string) => {
    setSharedFiles(prev => { const u = prev.filter(f => f.id !== id); save('office_shared_files', u); return u; });
  }, []);

  const getEmployeesByRole = useCallback((role: Role) => employees.filter(e => e.role === role), [employees]);

  const getTodayCheckIn = useCallback((employeeId: string) => {
    const today = new Date().toISOString().split('T')[0];
    return checkIns.find(r => r.employeeId === employeeId && r.date === today);
  }, [checkIns]);

  const getEmployeeWorkRecords = useCallback((employeeId: string, month?: number, year?: number) => {
    return workRecords.filter(r => {
      if (r.employeeId !== employeeId) return false;
      if (month !== undefined && r.month !== month) return false;
      if (year !== undefined && r.year !== year) return false;
      return true;
    });
  }, [workRecords]);

  const getMonthlyWordCount = useCallback((employeeId: string, month: number, year: number) => {
    return workRecords
      .filter(r => r.employeeId === employeeId && r.month === month && r.year === year)
      .reduce((sum, r) => sum + r.words, 0);
  }, [workRecords]);

  return (
    <DataContext.Provider value={{
      employees, holidays, notes, checkIns, leaves, tasks, workRecords, jobFeedbacks, sharedFiles,
      addEmployee, removeEmployee, addHoliday, removeHoliday, addNote,
      addCheckIn, updateCheckIn, addLeave, addTask, updateTask, removeTask,
      addWorkRecord, removeWorkRecord, addJobFeedback, addSharedFile, removeSharedFile,
      getEmployeesByRole, getTodayCheckIn, getEmployeeWorkRecords, getMonthlyWordCount,
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};
