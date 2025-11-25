// Const objects matching backend enums
export const UserRole = {
  Admin: 0,
  Student: 1
} as const;

export const Department = {
  CSE: 0,
  ECE: 1,
  EEE: 2,
  MECH: 3,
  CIVIL: 4,
  IT: 5
} as const;

export const Year = {
  First: 1,
  Second: 2,
  Third: 3,
  Fourth: 4
} as const;

export const ElectionStatus = {
  Upcoming: 0,
  Active: 1,
  Completed: 2
} as const;

// Type definitions
export type UserRole = typeof UserRole[keyof typeof UserRole];
export type Department = typeof Department[keyof typeof Department];
export type Year = typeof Year[keyof typeof Year];
export type ElectionStatus = typeof ElectionStatus[keyof typeof ElectionStatus];

// Department names mapping
export const DepartmentNames = {
  [Department.CSE]: 'Computer Science & Engineering',
  [Department.ECE]: 'Electronics & Communication Engineering',
  [Department.EEE]: 'Electrical & Electronics Engineering',
  [Department.MECH]: 'Mechanical Engineering',
  [Department.CIVIL]: 'Civil Engineering',
  [Department.IT]: 'Information Technology'
};

// Department short names for filters
export const DepartmentShortNames = {
  CSE: 'CSE',
  ECE: 'ECE', 
  EEE: 'EEE',
  MECH: 'MECH',
  CIVIL: 'CIVIL',
  IT: 'IT'
};

// DTOs matching backend
export interface UserDto {
  userId: number;
  userName: string;
  email: string;
  role: UserRole;
  studentId?: number;
  collegeId?: string;
  department: Department;
  year: Year;
}

export interface StudentDto {
  studentId: number;
  userId: number;
  collegeId: string;
  department: Department;
  year: Year;
  profileImagePath?: string;
  userName: string;
  email: string;
}

export interface ElectionDto {
  electionId: number;
  title: string;
  position: string;
  department: Department;
  startDate: string;
  endDate: string;
  registrationStart: string;
  registrationEnd: string;
  isActive: boolean;
  electionStatus: ElectionStatus;
  createdBy: number;
  adminUserName?: string;
  resultsDeclared?: boolean;
}

export interface CandidateDto {
  candidateId: number;
  studentId: number;
  electionId: number;
  studentName?: string;
  collegeId?: string;
  position: string;
  manifesto: string;
  slogan?: string;
  candidateImagePath?: string;
  electionTitle?: string;
  department?: string;
  year?: string;
  isApproved: boolean;
  voteCount?: number;
}

export interface VoteDto {
  voteId: number;
  votedAt: string;
  electionId: number;
  candidateId: number;
  studentId: number;
  electionTitle?: string;
  candidateName?: string;
  voterName?: string;
}

export interface VoteResultDto {
  candidateId: number;
  candidateName: string;
  collegeId: string;
  voteCount: number;
  votePercentage: number;
  candidateUserId?: number;
  candidateImagePath?: string;
}

// Request DTOs
export interface LoginDto {
  email: string;
  password: string;
}

export interface CompleteRegistrationDto {
  userName: string;
  email: string;
  password: string;
  collegeId: string;
  department: Department;
  year: Year;
  profileImagePath?: string;
}

export interface CreateElectionDto {
  title: string;
  position: string;
  department: Department;
  startDate: string;
  endDate: string;
  registrationStart: string;
  registrationEnd: string;
}

export interface UpdateElectionDto {
  title: string;
  position: string;
  department: Department;
  startDate: string;
  endDate: string;
  registrationStart: string;
  registrationEnd: string;
  isActive: boolean;
  electionStatus: ElectionStatus;
}

export interface CreateVoteDto {
  electionId: number;
  candidateId: number;
  studentId: number;
}

// Response types
export interface AuthResponse {
  user: UserDto;
  token: string;
}

export interface DashboardResponse {
  // Admin dashboard
  activeElections?: ElectionDto[];
  upcomingElections?: ElectionDto[];
  completedElections?: ElectionDto[];
  totalElections?: number;
  isFiltered?: boolean;
  
  // Student dashboard
  ongoingElections?: ElectionDto[];
}