import axios from 'axios';
import type { 
  UserDto, 
  CandidateDto, 
  ElectionDto, 
  LoginDto, 
  AuthResponse, 
  CompleteRegistrationDto,
  CreateVoteDto,
  VoteResultDto,
  StudentDto,
  DashboardResponse,
  CreateElectionDto,
  UpdateElectionDto
} from '../types/index';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:7002/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Override console.error to suppress expected 404 errors for student votes
const originalConsoleError = console.error;
console.error = (...args) => {
  const message = args.join(' ');
  if (message.includes('/vote/student-vote/') && message.includes('404')) {
    // Suppress expected 404 errors for student vote checks
    return;
  }
  originalConsoleError.apply(console, args);
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    
    // Suppress console errors for expected 400/403/404/500 responses
    const url = error.config?.url || '';
    const status = error.response?.status;
    
    // Handle student vote 404 - student hasn't voted yet
    if (status === 404 && url.includes('/vote/student-vote/')) {
      return Promise.resolve({ data: null });
    }
    
    // Handle other expected errors
    if (((status === 400 || status === 403) && url.includes('/candidate/election/')) || 
        (status === 500 && url.includes('/registration-status'))) {
      return Promise.resolve({ data: (status === 400 || status === 403) ? [] : { isRegistrationOpen: false } });
    }
    
    return Promise.reject(error);
  }
);

export const authService = {
  login: (credentials: LoginDto): Promise<AuthResponse> => {
    const formData = new FormData();
    formData.append('email', credentials.email);
    formData.append('password', credentials.password);
    return api.post('/auth/login', formData).then(res => ({
      user: res.data.user || res.data.User,
      token: res.data.token || res.data.Token
    }));
  },
  
  register: (data: CompleteRegistrationDto): Promise<AuthResponse> => {
    const formData = new FormData();
    formData.append('userName', data.userName);
    formData.append('email', data.email);
    formData.append('password', data.password);
    formData.append('collegeId', data.collegeId);
    formData.append('department', data.department.toString());
    formData.append('year', data.year.toString());
    if (data.profileImagePath) {
      formData.append('profileImagePath', data.profileImagePath);
    }
    return api.post('/auth/register', formData).then(res => ({
      user: res.data.user || res.data.User,
      token: res.data.token || res.data.Token
    }));
  }
};

export const electionService = {
  getAll: (): Promise<ElectionDto[]> =>
    api.get('/election/all').then(res => res.data),
    
  getDashboard: (filters?: { search?: string; status?: string; department?: string }): Promise<DashboardResponse> => {
  return api.get('/election/dashboard', {
    params: {
      search: filters?.search,
      status: filters?.status !== 'all' ? filters?.status : undefined,
      department: filters?.department !== 'all' ? filters?.department : undefined,
    }
  }).then(res => res.data);
},

  getAdminDashboardData: (filters?: { search?: string; status?: string; department?: string }): Promise<{
    dashboard: DashboardResponse;
    pendingCandidates: CandidateDto[];
    approvalHistory: CandidateDto[];
  }> => {
    return Promise.all([
      api.get('/election/dashboard', {
        params: {
          search: filters?.search,
          status: filters?.status !== 'all' ? filters?.status : undefined,
          department: filters?.department !== 'all' ? filters?.department : undefined,
        }
      }),
      api.get(`/candidate/pending-approvals${filters?.search ? `?search=${encodeURIComponent(filters.search)}` : ''}`),
      api.get('/candidate/approval-history')
    ]).then(([dashboardRes, candidatesRes, historyRes]) => ({
      dashboard: dashboardRes.data,
      pendingCandidates: candidatesRes.data,
      approvalHistory: historyRes.data
    }));
  },

    
  getActiveElections: (): Promise<ElectionDto[]> =>
    api.get('/election/active').then(res => res.data),
    
  getUpcomingElections: (): Promise<ElectionDto[]> =>
    api.get('/election/upcoming').then(res => res.data),
    
  getCompletedElections: (): Promise<ElectionDto[]> =>
    api.get('/election/completed').then(res => res.data),
    
  getElection: (id: number): Promise<ElectionDto> =>
    api.get(`/election/${id}`).then(res => res.data),
    
  getVotingStatus: (id: number): Promise<{isVotingActive: boolean}> =>
    api.get(`/election/${id}/voting-status`).then(res => res.data),
    
  getRegistrationStatus: (id: number): Promise<{isRegistrationOpen: boolean}> =>
    api.get(`/election/${id}/registration-status`)
      .then(res => res.data)
      .catch(() => ({ isRegistrationOpen: false })),
    
  createElection: (data: CreateElectionDto): Promise<ElectionDto> => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('position', data.position);
    formData.append('department', data.department.toString());
    formData.append('startDate', data.startDate);
    formData.append('endDate', data.endDate);
    formData.append('registrationStart', data.registrationStart);
    formData.append('registrationEnd', data.registrationEnd);
    return api.post('/election', formData).then(res => res.data);
  },
    
  updateElection: (id: number, data: UpdateElectionDto): Promise<ElectionDto> => {
    const formData = new FormData();
    formData.append('title', data.title);
    formData.append('position', data.position);
    formData.append('department', data.department.toString());
    formData.append('startDate', data.startDate);
    formData.append('endDate', data.endDate);
    formData.append('registrationStart', data.registrationStart);
    formData.append('registrationEnd', data.registrationEnd);
    formData.append('isActive', data.isActive.toString());
    formData.append('electionStatus', data.electionStatus.toString());
    return api.put(`/election/${id}`, formData).then(res => res.data);
  },
    
  deleteElection: (id: number): Promise<any> =>
    api.delete(`/election/${id}`).then(res => res.data),
    
  getVoteMonitoring: (id: number): Promise<any> =>
    api.get(`/election/${id}/vote-monitoring`).then(res => res.data),
    
  declareResults: (id: number): Promise<any> =>
    api.post(`/election/${id}/declare-results`).then(res => res.data),

  getElectionDetails: (id: number, userId?: number): Promise<{
    election: ElectionDto;
    candidates: CandidateDto[];
    studentData?: any;
    votingStatus: {isVotingActive: boolean};
    canVote?: {canVote: boolean};
    studentVote?: {candidateId: number} | null;
  }> => {
    return api.get(`/election/${id}/details`, {
      params: userId ? { userId } : {}
    }).then(res => res.data);
  }
};

export const candidateService = {
  getCandidatesByElection: (electionId: number): Promise<CandidateDto[]> =>
    api.get(`/candidate/election/${electionId}`)
      .then(res => res.data)
      .catch(err => {
        if (err.response?.status === 400 || err.response?.status === 403) {
          return [];
        }
        throw err;
      }),
    
  registerCandidate: (formData: FormData): Promise<{message: string; candidate: CandidateDto}> =>
    api.post('/candidate/register', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }).then(res => res.data),
  

    
  approveCandidate: (candidateId: number): Promise<any> =>
    api.put(`/candidate/${candidateId}/approve`).then(res => res.data),
    
  rejectCandidate: (candidateId: number): Promise<any> =>
    api.delete(`/candidate/${candidateId}/reject`).then(res => res.data),
    
  getRegistrationStatus: (studentId: number): Promise<{isRegistered: boolean; canRegister: boolean; electionId?: number; electionTitle?: string; position?: string; isApproved?: boolean}> =>
    api.get(`/candidate/registration-status/${studentId}`).then(res => res.data),
    
  isRegisteredForElection: (studentId: number, electionId: number): Promise<{isRegistered: boolean}> =>
    api.get(`/candidate/is-registered/${studentId}/${electionId}`).then(res => res.data),
    

};

export const voteService = {
  castVote: (voteData: CreateVoteDto): Promise<any> => {
    const formData = new FormData();
    formData.append('electionId', voteData.electionId.toString());
    formData.append('candidateId', voteData.candidateId.toString());
    formData.append('studentId', voteData.studentId.toString());
    return api.post('/vote', formData).then(res => res.data);
  },
  
  getResults: (electionId: number): Promise<VoteResultDto[]> =>
    api.get(`/vote/results/${electionId}`).then(res => res.data),
    
  canVote: (studentId: number, electionId: number): Promise<{canVote: boolean}> =>
    api.get(`/vote/can-vote/${studentId}/${electionId}`).then(res => res.data),
    
  getStudentVote: (studentId: number, electionId: number): Promise<{candidateId: number} | null> =>
    api.get(`/vote/student-vote/${studentId}/${electionId}`)
      .then(res => res.data)
      .catch(err => {
        if (err.response?.status === 404) {
          return null;
        }
        throw err;
      })
};

export const studentService = {
  getStudent: (id: number): Promise<StudentDto> =>
    api.get(`/student/${id}`).then(res => res.data),
    
  getStudentByUserId: (userId: number): Promise<StudentDto> =>
    api.get(`/student/by-user/${userId}`).then(res => res.data),
    
  checkEligibility: (id: number): Promise<{isEligible: boolean}> =>
    api.get(`/student/${id}/eligibility`).then(res => res.data)
};

export const userService = {
  getUser: (id: number): Promise<UserDto> =>
    api.get(`/user/${id}`).then(res => res.data)
};