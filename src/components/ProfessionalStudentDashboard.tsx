import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { electionService, studentService, candidateService, voteService } from '../services/api';
import Navigation from './Navigation';
import type { UserDto, ElectionDto, DashboardResponse, VoteResultDto } from '../types/index';
import { DepartmentNames, Year } from '../types/index';
import '../styles/professional-dashboard.css';

interface ProfessionalStudentDashboardProps {
  user: UserDto;
  onLogout: () => void;
}

export default function ProfessionalStudentDashboard({ user, onLogout }: ProfessionalStudentDashboardProps) {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [studentData, setStudentData] = useState<any>(null);
  const [registrationStatus, setRegistrationStatus] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [votingStatuses, setVotingStatuses] = useState<{[key: number]: boolean}>({});
  const [, setElectionResults] = useState<{[key: number]: VoteResultDto[]}>({});

  const [registrationMessage, setRegistrationMessage] = useState<{ type: 'success' | 'error' | 'info', text: string } | null>(null);
  const navigate = useNavigate();
  const hasLoaded = useRef(false);
  const isLoadingRef = useRef(false);

  const loadData = useCallback(async () => {
    if (hasLoaded.current || isLoadingRef.current) return;
    hasLoaded.current = true;
    isLoadingRef.current = true;
    
    try {
      setLoading(true);
      const [dashboardData, studentInfo] = await Promise.all([
        electionService.getDashboard(),
        studentService.getStudentByUserId(user.userId)
      ]);
      
      setDashboard(dashboardData);
      setStudentData(studentInfo);
      
      // Debug: Log student data to check year value
      console.log('Student data:', studentInfo);
      console.log('Student year:', studentInfo?.year, 'Type:', typeof studentInfo?.year);
      console.log('Year.Fourth:', Year.Fourth, 'Type:', typeof Year.Fourth);
      
      // Load additional data for 4th year students - flexible year checking
      const is4thYear = studentInfo && (
        studentInfo.year === Year.Fourth || 
        Number(studentInfo.year) === 4 || 
        String(studentInfo.year).toLowerCase() === 'fourth'
      );
      
      if (is4thYear) {
        try {
          const regStatus = await candidateService.getRegistrationStatus(studentInfo.studentId);
          setRegistrationStatus(regStatus);
        } catch (err) {
          console.log('Could not fetch registration status');
        }
      }

      // Load voting statuses only for active elections to reduce API calls
      const activeElections = dashboardData.ongoingElections || [];
      const statusMap: {[key: number]: boolean} = {};
      
      if (activeElections.length > 0) {
        const votingStatusPromises = activeElections.map(async (election) => {
          try {
            const canVoteStatus = await voteService.canVote(studentInfo.studentId, election.electionId);
            const now = new Date();
            const startDate = new Date(election.startDate);
            const endDate = new Date(election.endDate);
            const isActive = now >= startDate && now <= endDate;
            return { electionId: election.electionId, canVote: isActive && canVoteStatus.canVote };
          } catch {
            return { electionId: election.electionId, canVote: false };
          }
        });

        const statuses = await Promise.all(votingStatusPromises);
        statuses.forEach(status => {
          statusMap[status.electionId] = status.canVote;
        });
      }
      setVotingStatuses(statusMap);

      // Results will be loaded on-demand when user clicks Results tab
      setElectionResults({});

    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load data');
      hasLoaded.current = false;
    } finally {
      setLoading(false);
      isLoadingRef.current = false;
    }
  }, [user.userId]);

  useEffect(() => {
    loadData();
  }, []);

  const getElectionPhase = (election: ElectionDto) => {
    const now = new Date();
    const regStart = new Date(election.registrationStart);
    const regEnd = new Date(election.registrationEnd);
    const voteStart = new Date(election.startDate);
    const voteEnd = new Date(election.endDate);

    if (now < regStart) return { phase: 'Not Started', color: 'default', description: 'Registration not started' };
    if (now >= regStart && now <= regEnd) return { phase: 'Registration Open', color: 'info', description: '4th year students can register as candidates' };
    if (now > regEnd && now < voteStart) return { phase: 'Approval Period', color: 'warning', description: 'Candidates being approved' };
    if (now >= voteStart && now <= voteEnd) return { phase: 'Voting Active', color: 'success', description: 'All students can vote now' };
    if (now > voteEnd) return { phase: 'Completed', color: 'completed', description: 'Election completed' };
    return { phase: 'Unknown', color: 'default', description: 'Status unknown' };
  };

  const handleRegisterAsCandidate = (electionId: number) => {
    // Flexible 4th year checking
    const is4thYear = studentData && (
      studentData.year === Year.Fourth || 
      Number(studentData.year) === 4 || 
      String(studentData.year).toLowerCase() === 'fourth'
    );
    
    console.log('Registration check - Student year:', studentData?.year, 'Is 4th year:', is4thYear);
    
    if (!studentData || !is4thYear) {
      setRegistrationMessage({ type: 'error', text: `Only 4th year students can register as candidates. Your current year: ${studentData?.year}` });
      return;
    }
    if (registrationStatus?.isRegistered) {
      setRegistrationMessage({ type: 'error', text: `You have already registered for "${registrationStatus.electionTitle}". You can only register for one election.` });
      return;
    }
    navigate(`/candidate-register/${electionId}`);
  };

  const handleVote = (electionId: number) => {
    navigate(`/election/${electionId}`);
  };



  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStats = () => {
    const allElections = [...(dashboard?.ongoingElections || []), ...(dashboard?.upcomingElections || []), ...(dashboard?.completedElections || [])];
    const activeVoting = allElections.filter(e => getElectionPhase(e).phase === 'Voting Active').length;
    const canRegister = allElections.filter(e => getElectionPhase(e).phase === 'Registration Open').length;
    const completed = allElections.filter(e => getElectionPhase(e).phase === 'Completed').length;
    
    return { activeVoting, canRegister, completed, total: allElections.length };
  };

  if (loading) {
    return (
      <div>
        <Navigation user={user} onLogout={onLogout} />
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = getStats();
  const allElections = [...(dashboard?.ongoingElections || []), ...(dashboard?.upcomingElections || []), ...(dashboard?.completedElections || [])];

  return (
    <div className="professional-dashboard">
      <Navigation user={user} onLogout={onLogout} />
      
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div className="header-content">
            <h1>Student Dashboard</h1>
            <div className="user-info">
              <div className="user-details">
                <h2>Welcome, {user.userName}!</h2>
                {studentData && (
                  <div className="student-meta">
                    <span className="department">{DepartmentNames[studentData.department as keyof typeof DepartmentNames] || studentData.department || 'Unknown'}</span>
                    <span className="year">Year: {DepartmentNames[studentData.department as keyof typeof DepartmentNames] || studentData.department || 'Unknown'}</span>
                    <span className="college-id">{studentData.collegeId}</span>
                    {(studentData.year === Year.Fourth || Number(studentData.year) === 4 || String(studentData.year).toLowerCase() === 'fourth') && (
                      <span className={`eligibility-badge ${registrationStatus?.isRegistered ? 'registered' : 'eligible'}`}>
                        {registrationStatus?.isRegistered ? `Registered: ${registrationStatus.electionTitle}` : 'Eligible for Candidacy'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            <span className="alert-icon">⚠️</span>
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="stats-grid">
          <div className="stat-card voting">
            <div className="stat-icon">🗳️</div>
            <div className="stat-content">
              <h3>{stats.activeVoting}</h3>
              <p>Active Elections</p>
            </div>
          </div>
          <div className="stat-card registration">
            <div className="stat-icon">📝</div>
            <div className="stat-content">
              <h3>{stats.canRegister}</h3>
              <p>Open for Registration</p>
            </div>
          </div>
          <div className="stat-card completed">
            <div className="stat-icon">✅</div>
            <div className="stat-content">
              <h3>{stats.completed}</h3>
              <p>Completed Elections</p>
            </div>
          </div>
          <div className="stat-card total">
            <div className="stat-icon">📊</div>
            <div className="stat-content">
              <h3>{stats.total}</h3>
              <p>Total Elections</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <span className="tab-icon">📋</span>
            Overview
          </button>
          <button 
            className={`tab-btn ${activeTab === 'voting' ? 'active' : ''}`}
            onClick={() => setActiveTab('voting')}
          >
            <span className="tab-icon">🗳️</span>
            Active Voting
          </button>
          <button 
            className={`tab-btn ${activeTab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveTab('upcoming')}
          >
            <span className="tab-icon">⏰</span>
            Upcoming Elections
          </button>
          {(studentData?.year === Year.Fourth || Number(studentData?.year) === 4 || String(studentData?.year).toLowerCase() === 'fourth') && (
            <button 
              className={`tab-btn ${activeTab === 'registration' ? 'active' : ''}`}
              onClick={() => setActiveTab('registration')}
            >
              <span className="tab-icon">📝</span>
              Candidate Registration
            </button>
          )}
          <button 
            className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
            onClick={() => setActiveTab('results')}
          >
            <span className="tab-icon">📊</span>
            Results
          </button>
          <button 
            className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <span className="tab-icon">👤</span>
            Profile
          </button>
        </div>

        {/* Tab Content */}
        <div className="tab-content">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="overview-content">
              <h2>Dashboard Overview</h2>
              <div className="overview-grid">
                {allElections.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">📭</div>
                    <h3>No Elections Available</h3>
                    <p>There are currently no elections in your department.</p>
                  </div>
                ) : (
                  allElections.map(election => {
                    const phase = getElectionPhase(election);
                    return (
                      <div key={election.electionId} className="election-overview-card">
                        <div className="card-header">
                          <h3>{election.title}</h3>
                          <span className={`status-badge status-${phase.color}`}>
                            {phase.phase}
                          </span>
                        </div>
                        <div className="card-body">
                          <p><strong>Position:</strong> {election.position}</p>
                          <p><strong>Department:</strong> {DepartmentNames[election.department]}</p>
                          <p><strong>Voting Period:</strong> {formatDate(election.startDate)} - {formatDate(election.endDate)}</p>
                          <p className="phase-description">{phase.description}</p>
                        </div>
                        <div className="card-actions">
                          {phase.phase === 'Voting Active' && votingStatuses[election.electionId] && (
                            <button className="btn btn-success" onClick={() => handleVote(election.electionId)}>
                              Vote Now
                            </button>
                          )}
                          {phase.phase === 'Registration Open' && (studentData?.year === Year.Fourth || Number(studentData?.year) === 4 || String(studentData?.year).toLowerCase() === 'fourth') && !registrationStatus?.isRegistered && (
                            <button className="btn btn-info" onClick={() => handleRegisterAsCandidate(election.electionId)}>
                              Register as Candidate
                            </button>
                          )}
                          {phase.phase === 'Completed' && election.resultsDeclared && (
                            <button className="btn btn-success" onClick={() => navigate(`/results/${election.electionId}`)}>
                              🏆 View Results
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Active Voting Tab */}
          {activeTab === 'voting' && (
            <div className="voting-content">
              <h2>Active Elections - Vote Now</h2>
              <div className="elections-grid">
                {allElections.filter(e => getElectionPhase(e).phase === 'Voting Active').length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">🗳️</div>
                    <h3>No Active Elections</h3>
                    <p>There are currently no elections open for voting.</p>
                  </div>
                ) : (
                  allElections
                    .filter(e => getElectionPhase(e).phase === 'Voting Active')
                    .map(election => (
                      <div key={election.electionId} className="election-card voting-card">
                        <div className="card-header">
                          <h3>{election.title}</h3>
                          <span className="status-badge status-success">Voting Active</span>
                        </div>
                        <div className="card-body">
                          <p><strong>Position:</strong> {election.position}</p>
                          <p><strong>Ends:</strong> {formatDate(election.endDate)}</p>
                          <div className="voting-status">
                            {votingStatuses[election.electionId] ? (
                              <span className="can-vote">✅ You can vote</span>
                            ) : (
                              <span className="cannot-vote">❌ Already voted</span>
                            )}
                          </div>
                        </div>
                        <div className="card-actions">
                          <button 
                            className="btn btn-success"
                            onClick={() => handleVote(election.electionId)}
                            disabled={!votingStatuses[election.electionId]}
                          >
                            {votingStatuses[election.electionId] ? 'Vote Now' : 'Already Voted'}
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {/* Upcoming Elections Tab */}
          {activeTab === 'upcoming' && (
            <div className="upcoming-content">
              <h2>Upcoming Elections</h2>
              <div className="elections-grid">
                {dashboard?.upcomingElections?.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon">⏰</div>
                    <h3>No Upcoming Elections</h3>
                    <p>There are currently no upcoming elections scheduled.</p>
                  </div>
                ) : (
                  dashboard?.upcomingElections?.map(election => {
                    const phase = getElectionPhase(election);
                    return (
                      <div key={election.electionId} className="election-card upcoming-card">
                        <div className="card-header">
                          <h3>{election.title}</h3>
                          <span className={`status-badge status-${phase.color}`}>
                            {phase.phase}
                          </span>
                        </div>
                        <div className="card-body">
                          <p><strong>Position:</strong> {election.position}</p>
                          <p><strong>Registration:</strong> {formatDate(election.registrationStart)} - {formatDate(election.registrationEnd)}</p>
                          <p><strong>Voting:</strong> {formatDate(election.startDate)} - {formatDate(election.endDate)}</p>
                          <p className="phase-description">{phase.description}</p>
                        </div>
                        <div className="card-actions">
                          {phase.phase === 'Registration Open' && (studentData?.year === Year.Fourth || Number(studentData?.year) === 4 || String(studentData?.year).toLowerCase() === 'fourth') && !registrationStatus?.isRegistered && (
                            <button className="btn btn-info" onClick={() => handleRegisterAsCandidate(election.electionId)}>
                              Register as Candidate
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Candidate Registration Tab */}
          {activeTab === 'registration' && (studentData?.year === Year.Fourth || Number(studentData?.year) === 4 || String(studentData?.year).toLowerCase() === 'fourth') && (
            <div className="registration-content">
              <h2>Candidate Registration</h2>
              
              {/* Registration Message */}
              {registrationMessage && (
                <div className={`alert alert-${registrationMessage.type}`}>
                  <span className="alert-icon">{registrationMessage.type === 'success' ? '✅' : registrationMessage.type === 'error' ? '❌' : 'ℹ️'}</span>
                  <span>{registrationMessage.text}</span>
                  <button className="alert-close" onClick={() => setRegistrationMessage(null)}>×</button>
                </div>
              )}
              {registrationStatus?.isRegistered ? (
                <div className="alert alert-warning">
                  <span className="alert-icon">⚠️</span>
                  <div>
                    <strong>Already Registered:</strong> You are registered as a candidate for "{registrationStatus.electionTitle}" - {registrationStatus.position}.
                    <br />
                    <strong>Status:</strong> {registrationStatus.isApproved ? '✅ Approved' : '⏳ Pending Approval'}
                    <br />
                    You cannot register for another election.
                  </div>
                </div>
              ) : (
                <div className="elections-grid">
                  {allElections.filter(e => getElectionPhase(e).phase === 'Registration Open').length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">📝</div>
                      <h3>No Registration Open</h3>
                      <p>There are currently no elections open for candidate registration.</p>
                    </div>
                  ) : (
                    allElections
                      .filter(e => getElectionPhase(e).phase === 'Registration Open')
                      .map(election => (
                        <div key={election.electionId} className="election-card registration-card">
                          <div className="card-header">
                            <h3>{election.title}</h3>
                            <span className="status-badge status-info">Registration Open</span>
                          </div>
                          <div className="card-body">
                            <p><strong>Position:</strong> {election.position}</p>
                            <p><strong>Registration Ends:</strong> {formatDate(election.registrationEnd)}</p>
                            <p><strong>Voting Period:</strong> {formatDate(election.startDate)} - {formatDate(election.endDate)}</p>
                          </div>
                          <div className="card-actions">
                            <button className="btn btn-info" onClick={() => handleRegisterAsCandidate(election.electionId)}>
                              Register as Candidate
                            </button>
                          </div>
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Results Tab */}
          {activeTab === 'results' && (
            <div className="results-content">
              <h2>Election Results</h2>
              <div className="elections-grid">
                {(() => {
                  // Debug: Log all elections to see what data students receive
                  console.log('Student - All elections:', allElections.map(e => ({
                    id: e.electionId,
                    title: e.title,
                    phase: getElectionPhase(e).phase,
                    resultsDeclared: e.resultsDeclared,
                    endDate: e.endDate
                  })));
                  
                  // Filter elections that are completed AND have results declared
                  const declaredElections = allElections.filter(e => 
                    getElectionPhase(e).phase === 'Completed' && e.resultsDeclared === true
                  );
                  
                  console.log('Student - Declared elections:', declaredElections.length);
                  
                  if (declaredElections.length === 0) {
                    return (
                      <div className="empty-state">
                        <div className="empty-icon">📊</div>
                        <h3>No Results Available</h3>
                        <p>Results will appear here once the admin declares them for completed elections.</p>
                      </div>
                    );
                  }
                  
                  return declaredElections.map(election => (
                    <div key={election.electionId} className="election-card results-card">
                      <div className="card-header">
                        <h3>{election.title}</h3>
                        <span className="status-badge status-active">Results Available</span>
                      </div>
                      <div className="card-body">
                        <p><strong>Position:</strong> {election.position}</p>
                        <p><strong>Department:</strong> {DepartmentNames[election.department]}</p>
                        <p><strong>Completed:</strong> {formatDate(election.endDate)}</p>
                        <div style={{
                          marginTop: '16px',
                          padding: '12px',
                          background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
                          borderRadius: '8px',
                          border: '1px solid #22c55e'
                        }}>
                          <p style={{ 
                            margin: 0, 
                            color: '#166534', 
                            fontWeight: '600', 
                            fontSize: '14px' 
                          }}>
                            ✅ Official results have been declared and are now available for viewing.
                          </p>
                        </div>
                      </div>
                      <div className="card-actions">
                        <button 
                          className="btn btn-primary" 
                          onClick={() => navigate(`/results/${election.electionId}`)}
                          style={{
                            background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                            color: 'white',
                            border: 'none',
                            padding: '12px 24px',
                            borderRadius: '8px',
                            fontWeight: '600',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <span>🏆</span>
                          View Official Results
                        </button>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && studentData && (
            <div className="profile-content">
              <h2>Your Profile</h2>
              <div className="profile-card">
                <div className="profile-header">
                  <div className="profile-avatar">
                    {studentData.profileImagePath ? (
                      <img src={studentData.profileImagePath} alt="Profile" />
                    ) : (
                      <div className="avatar-placeholder">
                        {user.userName.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="profile-info">
                    <h3>{user.userName}</h3>
                    <p>{studentData.email}</p>
                  </div>
                </div>
                <div className="profile-details">
                  <div className="detail-row">
                    <span className="label">College ID:</span>
                    <span className="value">{studentData.collegeId}</span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Department:</span>
                    <span className="value">{DepartmentNames[studentData.department as keyof typeof DepartmentNames] || studentData.department || 'Unknown'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Academic Year:</span>
                    <span className="value">Year {studentData.year}</span>
                  </div>
                  <div className="detail-row">
                    <span className="label">Candidacy Status:</span>
                    <span className={`value ${(studentData.year === Year.Fourth || Number(studentData.year) === 4 || String(studentData.year).toLowerCase() === 'fourth') ? 'eligible' : 'not-eligible'}`}>
                      {(studentData.year === Year.Fourth || Number(studentData.year) === 4 || String(studentData.year).toLowerCase() === 'fourth') ? '✅ Eligible' : '❌ Not Eligible'}
                    </span>
                  </div>
                  {registrationStatus?.isRegistered && (
                    <div className="detail-row">
                      <span className="label">Registration Status:</span>
                      <span className="value registered">
                        Registered for "{registrationStatus.electionTitle}" - {registrationStatus.isApproved ? 'Approved' : 'Pending'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>


      </div>
    </div>
  );
}