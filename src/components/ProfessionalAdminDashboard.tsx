import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { electionService, candidateService, voteService } from '../services/api';
import { getImageUrl } from '../utils/imageUtils';
import CreateElection from './CreateElection';
import type { UserDto, ElectionDto, CandidateDto, DashboardResponse } from '../types/index';
import { DepartmentNames } from '../types/index';
import '../styles/admin-dashboard.css';
import '../styles/candidate-row.css';
import '../styles/history.css';

interface ProfessionalAdminDashboardProps {
  user: UserDto;
  onLogout: () => void;
}

export default function ProfessionalAdminDashboard({ user, onLogout }: ProfessionalAdminDashboardProps) {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [pendingCandidates, setPendingCandidates] = useState<CandidateDto[]>([]);
  const [activeTab, setActiveTab] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('tab') || 'overview';
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [approvalHistory, setApprovalHistory] = useState<CandidateDto[]>([]);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  
  // Candidate filtering and selection states
  const [candidateSearchTerm, setCandidateSearchTerm] = useState('');
  const [candidateElectionFilter] = useState('all');

  const [selectedCandidates, setSelectedCandidates] = useState<Set<number>>(new Set());
  const [bulkApproving, setBulkApproving] = useState(false);
  const [selectedElection, setSelectedElection] = useState<string | null>(null);
  const [selectedHistoryElection, setSelectedHistoryElection] = useState<string | null>(null);
  const [voteResults, setVoteResults] = useState<{[key: number]: any[]}>({});
  const [showVoteResults, setShowVoteResults] = useState<{[key: number]: boolean}>({});
  const navigate = useNavigate();
  const initRef = useRef(false);
  const historyLoadedRef = useRef(false);
  const loadingRef = useRef(false);

  const loadData = useCallback(async (currentSearchTerm?: string, currentStatusFilter?: string, currentDepartmentFilter?: string) => {
    if (loadingRef.current) return; // Prevent concurrent calls
    
    try {
      loadingRef.current = true;
      setLoading(true);
      const filters = {
        search: (currentSearchTerm ?? searchTerm).trim() || undefined,
        status: (currentStatusFilter ?? statusFilter) !== 'all' ? (currentStatusFilter ?? statusFilter) : undefined,
        department: (currentDepartmentFilter ?? departmentFilter) !== 'all' ? (currentDepartmentFilter ?? departmentFilter) : undefined
      };
      
      // Single API call to get all dashboard data
      const { dashboard: dashboardData, pendingCandidates: candidates, approvalHistory: history } = await electionService.getAdminDashboardData(filters);
      
      setDashboard(dashboardData);
      setPendingCandidates(candidates);
      setApprovalHistory(history);
      historyLoadedRef.current = true;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load data');
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    loadData();
  }, []);

  // Reload data when filters change (with debouncing for search)
  useEffect(() => {
    if (!initRef.current) return;
    
    const timeoutId = setTimeout(() => {
      loadData(searchTerm, statusFilter, departmentFilter);
    }, searchTerm ? 300 : 0); // Debounce search input, immediate for dropdowns
    
    return () => clearTimeout(timeoutId);
  }, [searchTerm, statusFilter, departmentFilter]);

  const canApproveReject = useCallback((candidate: CandidateDto) => {
    const allElections = [...(dashboard?.upcomingElections || []), ...(dashboard?.activeElections || []), ...(dashboard?.completedElections || [])];
    const election = allElections.find(e => e.title === candidate.electionTitle);
    if (!election) return false;
    
    const now = new Date();
    const regEnd = new Date(election.registrationEnd);
    const voteStart = new Date(election.startDate);
    
    return now > regEnd && now < voteStart;
  }, [dashboard]);

  const getFilteredCandidates = useCallback(() => {
    return pendingCandidates.filter(candidate => {
      const matchesSearch = candidateSearchTerm === '' || 
        candidate.studentName?.toLowerCase().includes(candidateSearchTerm.toLowerCase()) ||
        candidate.collegeId?.toLowerCase().includes(candidateSearchTerm.toLowerCase()) ||
        candidate.position.toLowerCase().includes(candidateSearchTerm.toLowerCase());
      
      const matchesElection = candidateElectionFilter === 'all' || 
        candidate.electionTitle === candidateElectionFilter;
      
      return matchesSearch && matchesElection;
    });
  }, [pendingCandidates, candidateSearchTerm, candidateElectionFilter]);

  const handleApproveCandidate = useCallback(async (candidateId: number) => {
    const candidate = pendingCandidates.find(c => c.candidateId === candidateId);
    if (candidate && !canApproveReject(candidate)) {
      setToast({
        message: 'Cannot approve candidate - registration period has not ended yet',
        type: 'error'
      });
      setTimeout(() => setToast(null), 5000);
      return;
    }

    try {
      await candidateService.approveCandidate(candidateId);
      
      // Immediately remove the approved candidate from the pending list
      setPendingCandidates(prev => prev.filter(c => c.candidateId !== candidateId));
      
      // Also remove from selected candidates if it was selected
      setSelectedCandidates(prev => {
        const newSet = new Set(prev);
        newSet.delete(candidateId);
        return newSet;
      });
      
      setToast({message: 'Candidate approved successfully!', type: 'success'});
      setTimeout(() => setToast(null), 5000);
      
      // Reload data to ensure consistency
      loadData();
    } catch (err: any) {
      setToast({message: err.response?.data?.message || 'Failed to approve candidate', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    }
  }, [loadData, pendingCandidates, canApproveReject]);

  const handleRejectCandidate = useCallback(async (candidateId: number) => {
    const candidate = pendingCandidates.find(c => c.candidateId === candidateId);
    if (candidate && !canApproveReject(candidate)) {
      setToast({
        message: 'Cannot reject candidate - registration period has not ended yet',
        type: 'error'
      });
      setTimeout(() => setToast(null), 5000);
      return;
    }

    if (!confirm('Are you sure you want to reject this candidate? This will permanently remove them from the election.')) return;
    
    try {
      await candidateService.rejectCandidate(candidateId);
      
      // Immediately remove the rejected candidate from the pending list
      setPendingCandidates(prev => prev.filter(c => c.candidateId !== candidateId));
      
      // Also remove from selected candidates if it was selected
      setSelectedCandidates(prev => {
        const newSet = new Set(prev);
        newSet.delete(candidateId);
        return newSet;
      });
      
      setToast({message: 'Candidate rejected successfully!', type: 'success'});
      setTimeout(() => setToast(null), 5000);
      
      // Reload data to ensure consistency
      loadData();
    } catch (err: any) {
      setToast({message: err.response?.data?.message || 'Failed to reject candidate', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    }
  }, [loadData, pendingCandidates, canApproveReject]);

  const handleBulkApproval = useCallback(async () => {
    if (selectedCandidates.size === 0) {
      setToast({message: 'Please select candidates to approve', type: 'error'});
      setTimeout(() => setToast(null), 5000);
      return;
    }

    // Check if any selected candidates are outside approval period
    const selectedCandidatesList = getFilteredCandidates().filter(c => selectedCandidates.has(c.candidateId));
    const candidatesOutsideApprovalPeriod = selectedCandidatesList.filter(c => !canApproveReject(c));
    
    if (candidatesOutsideApprovalPeriod.length > 0) {
      setToast({
        message: `Cannot approve ${candidatesOutsideApprovalPeriod.length} candidate(s) - registration period has not ended yet`,
        type: 'error'
      });
      setTimeout(() => setToast(null), 5000);
      return;
    }

    if (!confirm(`Are you sure you want to approve ${selectedCandidates.size} candidate(s)?`)) return;

    try {
      setBulkApproving(true);
      const approvalPromises = Array.from(selectedCandidates).map(candidateId => 
        candidateService.approveCandidate(candidateId)
      );
      
      await Promise.all(approvalPromises);
      
      // Immediately remove approved candidates from the pending list
      setPendingCandidates(prev => prev.filter(c => !selectedCandidates.has(c.candidateId)));
      
      setToast({message: `${selectedCandidates.size} candidate(s) approved successfully!`, type: 'success'});
      setTimeout(() => setToast(null), 5000);
      setSelectedCandidates(new Set());
      
      // Reload data to ensure consistency
      loadData();
    } catch (err: any) {
      setToast({message: err.response?.data?.message || 'Failed to approve some candidates', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    } finally {
      setBulkApproving(false);
    }
  }, [selectedCandidates, loadData, getFilteredCandidates, canApproveReject]);

  const handleSelectCandidate = useCallback((candidateId: number) => {
    setSelectedCandidates(prev => {
      const newSet = new Set(prev);
      if (newSet.has(candidateId)) {
        newSet.delete(candidateId);
      } else {
        newSet.add(candidateId);
      }
      return newSet;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    const filteredCandidates = selectedElection 
      ? getFilteredCandidates().filter(c => c.electionTitle === selectedElection)
      : getFilteredCandidates();
    const allIds = filteredCandidates.map(c => c.candidateId);
    setSelectedCandidates(new Set(allIds));
  }, [getFilteredCandidates, selectedElection]);

  const handleDeselectAll = useCallback(() => {
    setSelectedCandidates(new Set());
  }, []);

  const handleDeleteElection = useCallback(async (electionId: number) => {
    if (!confirm('Are you sure you want to delete this election? This action cannot be undone.')) return;
    try {
      await electionService.deleteElection(electionId);
      setToast({message: 'Election deleted successfully!', type: 'success'});
      setTimeout(() => setToast(null), 5000);
      loadData();
    } catch (err: any) {
      setToast({message: err.response?.data?.message || 'Failed to delete election', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    }
  }, [loadData]);

  const getElectionStatus = (election: ElectionDto) => {
    const now = new Date();
    const startDate = new Date(election.startDate);
    const endDate = new Date(election.endDate);
    const regStart = new Date(election.registrationStart);
    const regEnd = new Date(election.registrationEnd);

    if (now < regStart) return { status: 'Not Started', class: 'status-not-started' };
    if (now >= regStart && now <= regEnd) return { status: 'Registration', class: 'status-registration' };
    if (now > regEnd && now < startDate) return { status: 'Approval', class: 'status-approval' };
    if (now >= startDate && now <= endDate) return { status: 'Active', class: 'status-active' };
    return { status: 'Completed', class: 'status-completed' };
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="admin-dashboard">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      {/* Toast Notification */}
      {toast && (
        <div 
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            zIndex: 9999,
            minWidth: '300px',
            backgroundColor: toast.type === 'success' ? '#22c55e' : '#ef4444',
            color: 'white',
            padding: '16px',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>{toast.type === 'success' ? '✅' : '❌'}</span>
          <span>{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            style={{
              background: 'none',
              border: 'none',
              color: 'white',
              cursor: 'pointer',
              marginLeft: 'auto',
              fontSize: '16px'
            }}
          >
            ✕
          </button>
        </div>
      )}
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <div className="logo">
              <div className="logo-icon">🏛️</div>
              <div className="logo-text">
                <h1>Admin Portal</h1>
                <p>Excellence University</p>
              </div>
            </div>
          </div>
          <div className="header-right">
            <div className="user-info">
              <div className="user-avatar">
                {user.userName?.charAt(0).toUpperCase()}
              </div>
              <div className="user-details">
                <span className="user-name">{user.userName}</span>
                <span className="user-role">Administrator</span>
              </div>
            </div>
            <button className="logout-btn" onClick={onLogout}>
              <span>🚪</span>
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="dashboard-nav">
        <div className="nav-content">
          <button 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="nav-icon">📊</span>
            Overview
          </button>
          <button 
            className={`nav-item ${activeTab === 'elections' ? 'active' : ''}`}
            onClick={() => setActiveTab('elections')}
          >
            <span className="nav-icon">🗳️</span>
            Elections
          </button>
          <button 
            className={`nav-item ${activeTab === 'candidates' ? 'active' : ''}`}
            onClick={() => setActiveTab('candidates')}
          >
            <span className="nav-icon">👥</span>
            Candidates ({pendingCandidates.length})
          </button>
          <button 
            className={`nav-item ${activeTab === 'results' ? 'active' : ''}`}
            onClick={() => setActiveTab('results')}
          >
            <span className="nav-icon">📊</span>
            Results Management
          </button>
          <button 
            className={`nav-item ${activeTab === 'create' ? 'active' : ''}`}
            onClick={() => setActiveTab('create')}
          >
            <span className="nav-icon">➕</span>
            Create Election
          </button>
          <button 
            className={`nav-item ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            <span className="nav-icon">📋</span>
            Approval History
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="dashboard-main">
        {error && (
          <div className="error-alert">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {/* Overview Tab */}
        {activeTab === 'overview' && dashboard && (
          <div className="overview-content">
            <div className="page-header">
              <h2>Dashboard Overview</h2>
              <p>Manage elections and monitor system activity</p>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon total">📋</div>
                <div className="stat-info">
                  <h3>Total Elections</h3>
                  <div className="stat-number">{dashboard.totalElections || 0}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon active">🟢</div>
                <div className="stat-info">
                  <h3>Active Elections</h3>
                  <div className="stat-number">{dashboard.activeElections?.length || 0}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon upcoming">🔵</div>
                <div className="stat-info">
                  <h3>Upcoming Elections</h3>
                  <div className="stat-number">{dashboard.upcomingElections?.length || 0}</div>
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-icon pending">🟡</div>
                <div className="stat-info">
                  <h3>Pending Approvals</h3>
                  <div className="stat-number">{pendingCandidates.length}</div>
                </div>
              </div>
            </div>

            {/* Recent Elections */}
            <div className="content-section">
              <div className="section-header">
                <h3>Recent Elections</h3>
                <button 
                  className="btn btn-primary"
                  onClick={() => setActiveTab('elections')}
                >
                  View All
                </button>
              </div>
              <div className="elections-list">
                {[...(dashboard.activeElections || []), ...(dashboard.upcomingElections || [])]
                  .slice(0, 3)
                  .map((election) => {
                    const statusInfo = getElectionStatus(election);
                    return (
                      <div key={election.electionId} className="election-item">
                        <div className="election-info">
                          <h4>{election.title}</h4>
                          <p>{election.position} • {DepartmentNames[election.department]}</p>
                          <span className={`status-badge ${statusInfo.class}`}>
                            {statusInfo.status}
                          </span>
                        </div>
                        <div className="election-dates">
                          <span>{formatDate(election.startDate)} - {formatDate(election.endDate)}</span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* Elections Tab */}
        {activeTab === 'elections' && dashboard && (
          <div className="elections-content">
            <div className="page-header">
              <h2>Elections Management</h2>
              <p>Monitor and manage all elections</p>
            </div>

            {/* Filters */}
            <div className="filters-section">
              <div className="filter-group">
                <input
                  type="text"
                  placeholder="Search elections..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>
              <div className="filter-group">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Status</option>
                  <option value="not-started">Not Started</option>
                  <option value="registration">Registration</option>
                  <option value="voting">Voting</option>
                  <option value="ended">Ended</option>
                </select>
              </div>
              <div className="filter-group">
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="all">All Departments</option>
                  {Object.entries(DepartmentNames).map(([key, name]) => (
                    <option key={key} value={key}>{name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Elections Grid */}
            <div className="elections-grid">
              {(() => {
                const allElections = [...(dashboard.upcomingElections || []), ...(dashboard.activeElections || []), ...(dashboard.completedElections || [])];
                console.log('All elections before filtering:', allElections.map(e => ({ id: e.electionId, title: e.title, department: e.department, departmentName: DepartmentNames[e.department] })));
                
                // Frontend filtering to handle backend returning department names as strings
                const filteredElections = allElections.filter((election) => {
                  if (departmentFilter === 'all') return true;
                  
                  // Create mapping from filter value to department name
                  const deptMapping: {[key: string]: string} = {
                    '0': 'CSE',
                    '1': 'ECE', 
                    '2': 'EEE',
                    '3': 'MECH',
                    '4': 'CIVIL',
                    '5': 'IT'
                  };
                  
                  const expectedDeptName = deptMapping[departmentFilter];
                  const matchesDepartment = (election.department as any) === expectedDeptName || election.department === Number(departmentFilter);
                  
                  console.log(`Election ${election.title}: department=${election.department}, expectedDept=${expectedDeptName}, filter=${departmentFilter}, matches=${matchesDepartment}`);
                  return matchesDepartment;
                });
                
                console.log('Filtered elections:', filteredElections.map(e => ({ id: e.electionId, title: e.title, department: e.department })));
                
                // Show empty state if no elections after filtering
                if (filteredElections.length === 0) {
                  const selectedDeptName = departmentFilter !== 'all' ? DepartmentNames[Number(departmentFilter) as keyof typeof DepartmentNames] : null;
                  return (
                    <div key="empty-state" className="empty-state" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
                      <div className="empty-icon" style={{ fontSize: '48px', marginBottom: '16px' }}>🗳️</div>
                      <h3>No Elections Available</h3>
                      <p>
                        {selectedDeptName 
                          ? `No elections found for ${selectedDeptName} department.`
                          : searchTerm 
                            ? `No elections match your search "${searchTerm}".`
                            : 'No elections match the selected filters.'}
                      </p>
                      <button 
                        className="btn btn-primary"
                        onClick={() => {
                          setSearchTerm('');
                          setStatusFilter('all');
                          setDepartmentFilter('all');
                        }}
                        style={{ marginTop: '16px' }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  );
                }
                
                return filteredElections.map((election) => {
                  const statusInfo = getElectionStatus(election);
                  return (
                    <div key={election.electionId} className="election-card">
                      <div className="card-header">
                        <h3>{election.title}</h3>
                        <span className={`status-badge ${statusInfo.class}`}>
                          {statusInfo.status}
                        </span>
                      </div>
                      <div className="card-body">
                        <p className="election-position">{election.position}</p>
                        <p className="election-department">{DepartmentNames[election.department]}</p>
                        <div className="election-timeline">
                          <div className="timeline-item">
                            <span className="timeline-label">Registration:</span>
                            <span className="timeline-date">
                              {formatDate(election.registrationStart)} - {formatDate(election.registrationEnd)}
                            </span>
                          </div>
                          <div className="timeline-item">
                            <span className="timeline-label">Voting:</span>
                            <span className="timeline-date">
                              {formatDate(election.startDate)} - {formatDate(election.endDate)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="card-actions">
                        <button 
                          className="btn btn-outline"
                          onClick={() => navigate(`/election/${election.electionId}`)}
                        >
                          View Details
                        </button>
                        {statusInfo.status === 'Not Started' && (
                          <>
                            <button 
                              className="btn btn-primary"
                              onClick={() => navigate(`/edit-election/${election.electionId}`)}
                            >
                              ✏️ Edit
                            </button>
                            <button 
                              className="btn btn-danger"
                              onClick={() => handleDeleteElection(election.electionId)}
                            >
                              🗑️ Delete
                            </button>
                          </>
                        )}
                        {election.resultsDeclared && (
                          <button 
                            className="btn btn-success"
                            onClick={() => navigate(`/results/${election.electionId}`)}
                          >
                            View Results
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              })()
              }
            </div>
          </div>
        )}

        {/* Candidates Tab */}
        {activeTab === 'candidates' && (
          <div className="candidates-content">
            <div className="page-header">
              <h2>Candidate Approvals</h2>
              <p>Review and approve candidate registrations</p>
              {selectedElection && (
                <button 
                  className="btn btn-outline"
                  onClick={() => setSelectedElection(null)}
                  style={{ marginTop: '10px' }}
                >
                  ← Back to Elections
                </button>
              )}
            </div>

            {pendingCandidates.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">👥</div>
                <h3>No Pending Approvals</h3>
                <p>All candidate registrations have been processed.</p>
              </div>
            ) : !selectedElection ? (
              /* Election Selection View */
              <div className="elections-grid">
                {[...new Set(pendingCandidates.map(c => c.electionTitle))].map(electionTitle => {
                  const electionCandidates = pendingCandidates.filter(c => c.electionTitle === electionTitle);
                  const approvalPeriodCandidates = electionCandidates.filter(c => canApproveReject(c));
                  
                  return (
                    <div 
                      key={electionTitle} 
                      className="election-card"
                      onClick={() => setSelectedElection(electionTitle || null)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="card-header">
                        <h3>{electionTitle}</h3>
                        <span className="status-badge status-pending">
                          {electionCandidates.length} Candidates
                        </span>
                      </div>
                      <div className="card-body">
                        <p>Total Candidates: {electionCandidates.length}</p>
                        <p>Can Approve: {approvalPeriodCandidates.length}</p>
                        <p>Departments: {[...new Set(electionCandidates.map(c => c.department))].join(', ')}</p>
                      </div>
                      <div className="card-actions">
                        <button className="btn btn-primary">
                          Review Candidates →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Candidate List View for Selected Election */
              <>
                <div className="page-header" style={{ marginBottom: '20px' }}>
                  <h3>Candidates for: {selectedElection}</h3>
                </div>
                
                {/* Filters and Bulk Actions */}
                <div className="filters-section" style={{ marginBottom: '20px' }}>
                  <div className="filter-group">
                    <input
                      type="text"
                      placeholder="Search candidates..."
                      value={candidateSearchTerm}
                      onChange={(e) => setCandidateSearchTerm(e.target.value)}
                      className="search-input"
                    />
                  </div>

                </div>

                {/* Bulk Actions */}
                <div className="bulk-actions" style={{ marginBottom: '20px', padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '14px', color: '#6b7280' }}>
                    {selectedCandidates.size > 0 ? `${selectedCandidates.size} candidate(s) selected` : 'No candidates selected'}
                  </span>
                  <button 
                    className="btn btn-outline"
                    onClick={handleSelectAll}
                    disabled={getFilteredCandidates().filter(c => c.electionTitle === selectedElection).length === 0}
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    Select All ({getFilteredCandidates().filter(c => c.electionTitle === selectedElection).length})
                  </button>
                  <button 
                    className="btn btn-outline"
                    onClick={handleDeselectAll}
                    disabled={selectedCandidates.size === 0}
                    style={{ fontSize: '12px', padding: '6px 12px' }}
                  >
                    Deselect All
                  </button>
                  <button 
                    className="btn btn-success"
                    onClick={handleBulkApproval}
                    disabled={selectedCandidates.size === 0 || bulkApproving}
                    style={{ fontSize: '12px', padding: '6px 12px', marginLeft: 'auto' }}
                  >
                    {bulkApproving ? 'Approving...' : `Approve Selected (${selectedCandidates.size})`}
                  </button>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Select</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Photo</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Name</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>ID</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Dept</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Position</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Manifesto</th>
                        <th style={{ padding: '12px 8px', textAlign: 'center', fontSize: '14px', fontWeight: '600' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getFilteredCandidates().filter(c => c.electionTitle === selectedElection).map((candidate) => (
                        <tr key={candidate.candidateId} style={{ borderBottom: '1px solid #e9ecef' }}>
                          <td style={{ padding: '8px' }}>
                            <input
                              type="checkbox"
                              checked={selectedCandidates.has(candidate.candidateId)}
                              onChange={() => handleSelectCandidate(candidate.candidateId)}
                              style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                            />
                          </td>
                          <td style={{ padding: '8px' }}>
                            {candidate.candidateImagePath ? (
                              <img 
                                src={getImageUrl(candidate.candidateImagePath)!}
                                alt={candidate.studentName}
                                style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const fallback = target.parentElement?.querySelector('.avatar-fallback') as HTMLElement;
                                  if (fallback) fallback.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div 
                              className="avatar-fallback"
                              style={{ 
                                display: candidate.candidateImagePath ? 'none' : 'flex',
                                width: '40px', 
                                height: '40px', 
                                borderRadius: '50%', 
                                backgroundColor: '#6366f1', 
                                color: 'white', 
                                alignItems: 'center', 
                                justifyContent: 'center',
                                fontSize: '16px',
                                fontWeight: '600'
                              }}
                            >
                              {candidate.studentName?.charAt(0).toUpperCase()}
                            </div>
                          </td>
                          <td style={{ padding: '8px', fontSize: '14px', fontWeight: '500' }}>{candidate.studentName}</td>
                          <td style={{ padding: '8px', fontSize: '14px' }}>{candidate.collegeId}</td>
                          <td style={{ padding: '8px', fontSize: '14px' }}>{candidate.department}</td>
                          <td style={{ padding: '8px', fontSize: '14px' }}>{candidate.position}</td>
                          <td style={{ padding: '8px', fontSize: '13px', maxWidth: '200px' }}>
                            <div style={{ 
                              overflow: 'hidden', 
                              textOverflow: 'ellipsis', 
                              whiteSpace: 'nowrap',
                              cursor: 'pointer'
                            }} title={candidate.manifesto}>
                              {candidate.manifesto}
                            </div>
                            {candidate.slogan && (
                              <div style={{ fontSize: '12px', color: '#6b7280', fontStyle: 'italic', marginTop: '2px' }}>
                                "{candidate.slogan}"
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '8px', textAlign: 'center' }}>
                            <div style={{ display: 'flex', gap: '4px', justifyContent: 'center' }}>
                              <button 
                                className="btn btn-success"
                                onClick={() => handleApproveCandidate(candidate.candidateId)}
                                disabled={!canApproveReject(candidate)}
                                title={!canApproveReject(candidate) ? 'Can only approve during approval period' : ''}
                                style={{ fontSize: '12px', padding: '4px 8px' }}
                              >
                                ✓
                              </button>
                              <button 
                                className="btn btn-danger"
                                onClick={() => handleRejectCandidate(candidate.candidateId)}
                                disabled={!canApproveReject(candidate)}
                                title={!canApproveReject(candidate) ? 'Can only reject during approval period' : ''}
                                style={{ fontSize: '12px', padding: '4px 8px' }}
                              >
                                ✗
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {getFilteredCandidates().filter(c => c.electionTitle === selectedElection).length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">🔍</div>
                    <h3>No Candidates Found</h3>
                    <p>No candidates match the current filters for this election.</p>
                    <button 
                      className="btn btn-primary"
                      onClick={() => {
                        setCandidateSearchTerm('');
                      }}
                      style={{ marginTop: '16px' }}
                    >
                      Clear Filters
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Results Management Tab */}
        {activeTab === 'results' && (
          <div className="results-content">
            <div className="page-header">
              <h2>Results Management</h2>
              <p>Monitor vote counts and declare election results</p>
            </div>

            <div className="elections-grid">
              {(() => {
                const completedElections = [...(dashboard?.completedElections || [])]
                  .filter(election => {
                    const now = new Date();
                    const endDate = new Date(election.endDate);
                    return now >= endDate; // Only show elections that have completely ended
                  });

                if (completedElections.length === 0) {
                  return (
                    <div className="empty-state" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
                      <div className="empty-icon" style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
                      <h3>No Completed Elections</h3>
                      <p>No elections have ended yet. Results will appear here once voting periods end.</p>
                    </div>
                  );
                }

                return completedElections.map((election) => {
                  console.log(`Election ${election.title}: resultsDeclared = ${election.resultsDeclared}`);
                  return (
                    <div key={election.electionId} className="election-card">
                      <div className="card-header">
                        <h3>{election.title}</h3>
                        <span className={`status-badge ${election.resultsDeclared === true ? 'status-active' : 'status-warning'}`}>
                          {election.resultsDeclared === true ? 'Results Declared' : 'Pending Declaration'}
                        </span>
                      </div>
                      <div className="card-body">
                        <p className="election-position">{election.position}</p>
                        <p className="election-department">{DepartmentNames[election.department]}</p>
                        <div className="election-timeline">
                          <div className="timeline-item">
                            <span className="timeline-label">Voting Ended:</span>
                            <span className="timeline-date">{formatDate(election.endDate)}</span>
                          </div>
                          <div className="timeline-item">
                            <span className="timeline-label">Status:</span>
                            <span className={`timeline-status ${election.resultsDeclared === true ? 'declared' : 'pending'}`}>
                              {election.resultsDeclared === true ? 'Results Available to Students' : 'Results Hidden from Students'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="card-actions">
                        <button 
                          className="btn btn-outline"
                          onClick={async () => {
                            try {
                              const results = await voteService.getResults(election.electionId);
                              setVoteResults(prev => ({ ...prev, [election.electionId]: results }));
                              setShowVoteResults(prev => ({ ...prev, [election.electionId]: !prev[election.electionId] }));
                            } catch (err: any) {
                              setToast({message: err.response?.data?.message || 'Failed to load vote counts', type: 'error'});
                              setTimeout(() => setToast(null), 5000);
                            }
                          }}
                        >
                          📊 {showVoteResults[election.electionId] ? 'Hide' : 'View'} Vote Counts
                        </button>
                        {!election.resultsDeclared ? (
                          <button 
                            className="btn btn-success"
                            onClick={async () => {
                              if (!confirm(`Are you sure you want to declare results for "${election.title}"? This will make results visible to students in the ${DepartmentNames[election.department] || election.department || 'Unknown'} department.`)) return;
                              try {
                                await electionService.declareResults(election.electionId);
                                setToast({message: 'Results declared successfully! Students can now view the results.', type: 'success'});
                                setTimeout(() => setToast(null), 5000);
                                loadData();
                              } catch (err: any) {
                                setToast({message: err.response?.data?.message || 'Failed to declare results', type: 'error'});
                                setTimeout(() => setToast(null), 5000);
                              }
                            }}
                          >
                            🎯 Declare Results
                          </button>
                        ) : (
                          <>
                            <button 
                              className="btn btn-success"
                              disabled
                              style={{ opacity: 0.7, cursor: 'not-allowed' }}
                            >
                              ✅ Results Already Declared
                            </button>
                            <button 
                              className="btn btn-primary"
                              onClick={() => navigate(`/results/${election.electionId}`)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '12px 20px',
                                fontSize: '14px',
                                fontWeight: '600',
                                borderRadius: '8px',
                                background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                                border: 'none',
                                color: 'white',
                                boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
                                transition: 'all 0.2s ease',
                                cursor: 'pointer'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-1px)';
                                e.currentTarget.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
                              }}
                            >
                              <svg 
                                width="16" 
                                height="16" 
                                viewBox="0 0 24 24" 
                                fill="none" 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                strokeLinecap="round" 
                                strokeLinejoin="round"
                              >
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                <circle cx="12" cy="12" r="3"></circle>
                              </svg>
                              <span>View Published Results</span>
                              <svg 
                                width="14" 
                                height="14" 
                                viewBox="0 0 24 24" 
                                fill="none" 
                                stroke="currentColor" 
                                strokeWidth="2" 
                                strokeLinecap="round" 
                                strokeLinejoin="round"
                              >
                                <polyline points="9,18 15,12 9,6"></polyline>
                              </svg>
                            </button>
                          </>
                        )}
                      </div>
                      
                      {/* Vote Results Display */}
                      {showVoteResults[election.electionId] && voteResults[election.electionId] && (
                        <div style={{ 
                          marginTop: '20px', 
                          padding: '20px', 
                          backgroundColor: '#f8fafc', 
                          borderRadius: '8px', 
                          border: '1px solid #e2e8f0' 
                        }}>
                          <h4 style={{ marginBottom: '16px', color: '#1e293b', fontWeight: '600' }}>Current Vote Counts</h4>
                          
                          {voteResults[election.electionId].length === 0 ? (
                            <p style={{ color: '#6b7280', textAlign: 'center', padding: '20px' }}>No votes have been cast yet.</p>
                          ) : (
                            <>
                              <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '6px', overflow: 'hidden' }}>
                                  <thead>
                                    <tr style={{ backgroundColor: '#f1f5f9' }}>
                                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Rank</th>
                                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>Candidate</th>
                                      <th style={{ padding: '12px', textAlign: 'left', fontWeight: '600', color: '#374151' }}>College ID</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Votes</th>
                                      <th style={{ padding: '12px', textAlign: 'center', fontWeight: '600', color: '#374151' }}>Percentage</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {voteResults[election.electionId]
                                      .sort((a: any, b: any) => b.voteCount - a.voteCount)
                                      .map((result: any, index: number) => {
                                        const totalVotes = voteResults[election.electionId].reduce((sum: number, r: any) => sum + r.voteCount, 0);
                                        const percentage = totalVotes > 0 ? ((result.voteCount / totalVotes) * 100).toFixed(1) : '0.0';
                                        const isLeading = index === 0 && result.voteCount > 0;
                                        
                                        return (
                                          <tr key={result.candidateId} style={{ 
                                            borderBottom: '1px solid #f1f5f9',
                                            backgroundColor: isLeading ? '#f0fdf4' : 'white'
                                          }}>
                                            <td style={{ 
                                              padding: '12px', 
                                              fontWeight: isLeading ? '600' : '400',
                                              color: isLeading ? '#166534' : '#374151'
                                            }}>
                                              #{index + 1}
                                              {isLeading && <span style={{ marginLeft: '8px' }}>👑</span>}
                                            </td>
                                            <td style={{ 
                                              padding: '12px', 
                                              fontWeight: isLeading ? '600' : '500',
                                              color: isLeading ? '#166534' : '#1f2937'
                                            }}>
                                              {result.candidateName}
                                            </td>
                                            <td style={{ 
                                              padding: '12px', 
                                              color: '#6b7280',
                                              fontFamily: 'monospace'
                                            }}>
                                              {result.collegeId}
                                            </td>
                                            <td style={{ 
                                              padding: '12px', 
                                              textAlign: 'center',
                                              fontWeight: '600',
                                              fontSize: '1.1em',
                                              color: isLeading ? '#166534' : '#1f2937'
                                            }}>
                                              {result.voteCount}
                                            </td>
                                            <td style={{ 
                                              padding: '12px', 
                                              textAlign: 'center',
                                              fontWeight: '500',
                                              color: isLeading ? '#166534' : '#6b7280'
                                            }}>
                                              {percentage}%
                                            </td>
                                          </tr>
                                        );
                                      })
                                    }
                                  </tbody>
                                </table>
                              </div>
                              
                              <div style={{ marginTop: '16px', textAlign: 'center', color: '#6b7280' }}>
                                <strong>Total Votes Cast: {voteResults[election.electionId].reduce((sum: number, r: any) => sum + r.voteCount, 0)}</strong>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                });
              })()
              }
            </div>
          </div>
        )}

        {/* Create Election Tab */}
        {activeTab === 'create' && (
          <div className="create-content">
            <CreateElection onElectionCreated={() => {
              setToast({message: 'Election created successfully!', type: 'success'});
              setTimeout(() => setToast(null), 5000);
              loadData();
            }} />
          </div>
        )}

        {/* Approval History Tab */}
        {activeTab === 'history' && (
          <div className="history-content">
            <div className="page-header">
              <h2>Approval History</h2>
              <p>View all previous candidate approvals and rejections</p>
              {selectedHistoryElection && (
                <button 
                  className="btn btn-outline"
                  onClick={() => setSelectedHistoryElection(null)}
                  style={{ marginTop: '10px' }}
                >
                  ← Back to Elections
                </button>
              )}
            </div>

            {approvalHistory.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <h3>No Approval History</h3>
                <p>No candidate approvals or rejections have been made yet.</p>
              </div>
            ) : !selectedHistoryElection ? (
              /* Election Selection View */
              <div className="elections-grid">
                {[...new Set(approvalHistory.map(c => c.electionTitle))].map(electionTitle => {
                  const electionCandidates = approvalHistory.filter(c => c.electionTitle === electionTitle);
                  const approvedCount = electionCandidates.filter(c => c.isApproved).length;
                  const rejectedCount = electionCandidates.length - approvedCount;
                  
                  return (
                    <div 
                      key={electionTitle} 
                      className="election-card"
                      onClick={() => setSelectedHistoryElection(electionTitle || null)}
                      style={{ cursor: 'pointer' }}
                    >
                      <div className="card-header">
                        <h3>{electionTitle}</h3>
                        <span className="status-badge status-completed">
                          {electionCandidates.length} Processed
                        </span>
                      </div>
                      <div className="card-body">
                        <p>Processed Candidates: {electionCandidates.length}</p>
                        <p style={{ color: '#22c55e' }}>Approved: {approvedCount}</p>
                        {rejectedCount > 0 && <p style={{ color: '#ef4444' }}>Rejected: {rejectedCount}</p>}
                      </div>
                      <div className="card-actions">
                        <button className="btn btn-primary">
                          View History →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* History Table View for Selected Election */
              <>
                <div className="page-header" style={{ marginBottom: '20px' }}>
                  <h3>Approval History for: {selectedHistoryElection}</h3>
                </div>
                
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: 'white', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #dee2e6' }}>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Name</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>ID</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Department</th>
                        <th style={{ padding: '12px 8px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Position</th>
                        <th style={{ padding: '12px 8px', textAlign: 'center', fontSize: '14px', fontWeight: '600' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {approvalHistory.filter(c => c.electionTitle === selectedHistoryElection).map((candidate) => (
                        <tr key={candidate.candidateId} style={{ borderBottom: '1px solid #e9ecef' }}>
                          <td style={{ padding: '12px 8px', fontSize: '14px', fontWeight: '500' }}>{candidate.studentName}</td>
                          <td style={{ padding: '12px 8px', fontSize: '14px' }}>{candidate.collegeId}</td>
                          <td style={{ padding: '12px 8px', fontSize: '14px' }}>
                            {typeof candidate.department === 'string' 
                              ? candidate.department 
                              : candidate.department !== undefined 
                                ? (DepartmentNames[candidate.department as keyof typeof DepartmentNames] || candidate.department) 
                                : 'Unknown'}
                          </td>
                          <td style={{ padding: '12px 8px', fontSize: '14px' }}>{candidate.position}</td>
                          <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                            <span className={`status-badge ${candidate.isApproved ? 'status-active' : 'status-danger'}`} style={{ fontSize: '12px' }}>
                              {candidate.isApproved ? '✓ Approved' : '✗ Rejected'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {approvalHistory.filter(c => c.electionTitle === selectedHistoryElection).length === 0 && (
                  <div className="empty-state">
                    <div className="empty-icon">📋</div>
                    <h3>No History Found</h3>
                    <p>No approval history found for this election.</p>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}