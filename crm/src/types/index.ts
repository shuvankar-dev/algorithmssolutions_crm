export type Role = 'BDM' | 'Writer' | 'Developer' | 'Other';
export type UserType = 'admin' | 'employee';

export interface Employee {
  id: string;
  name: string;
  email: string;
  role: Role;
  joinDate: string;
  password?: string;
}

export interface Holiday {
  id: string;
  date: string;
  name: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  createdBy: string;
  targetEmployeeIds: string[] | 'all';
}

export interface CheckInRecord {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  breakStart: string | null;
  breakEnd: string | null;
  totalWorkMinutes: number;
  totalBreakMinutes: number;
  isExtraDay: boolean;
}

export interface LeaveRecord {
  id: string;
  employeeId: string;
  date: string;
  type: 'casual' | 'npl';
}

export type WorkResult = 'Submitted' | 'Pending' | 'Revision' | 'Rejected';
export type WorkRemarks = 'Fresh' | 'Revision' | 'Urgent' | 'Rewrite';
export type WorkType = 'content' | 'software';

export interface WorkRecord {
  id: string;
  employeeId: string;
  date: string;
  workType: WorkType;
  // Content work fields
  jobId: string;
  words: number;
  result: WorkResult;
  remarks: WorkRemarks;
  // Software work fields
  projectName?: string;
  taskDescription?: string;
  hoursWorked?: number;
  // Common
  leave: 'Present' | 'Absent' | 'Half Day';
  month: number;
  year: number;
}

export interface Task {
  id: string;
  jobId: string; // unique client-provided ID like SAN0001
  title: string;
  description: string;
  assignedTo: string[]; // multiple employee IDs
  createdBy: string;
  status: 'pending' | 'in-progress' | 'completed';
  createdAt: string;
  completedAt: string | null;
  month: number;
  year: number;
}

export interface JobFeedback {
  id: string;
  jobId: string;
  message: string;
  result: 'excellent' | 'good' | 'needs-improvement' | 'failed';
  createdAt: string;
  createdBy: string;
}

export interface SharedFile {
  id: string;
  name: string;
  size: number;
  type: string;
  data: string; // base64
  uploadedBy: string;
  uploadedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  type: UserType;
  role?: Role;
}
