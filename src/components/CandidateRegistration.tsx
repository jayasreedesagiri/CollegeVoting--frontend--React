import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { electionService } from '../services/api';
import type { UserDto, ElectionDto } from '../types/index';
import { UserRole, DepartmentNames } from '../types/index';
import Navigation from './Navigation';
import CandidateRegistrationForm from './CandidateRegistrationForm';

interface CandidateRegistrationProps {
  user: UserDto;
  onLogout: () => void;
}

export default function CandidateRegistration({ user, onLogout }: CandidateRegistrationProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<ElectionDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(true);
  const [registrationStatus, setRegistrationStatus] = useState<{isRegistrationOpen: boolean} | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const hasLoaded = useRef(false);

  useEffect(() => {
    if (hasLoaded.current) return;
    if (id && user.role === UserRole.Student) {
      hasLoaded.current = true;
      loadElectionAndCheckRegistration(parseInt(id));
    }
  }, [id, user.role]);

  const loadElectionAndCheckRegistration = useCallback(async (electionId: number) => {
    try {
      // Load election and registration status in parallel
      const [electionData, registrationStatusData] = await Promise.all([
        electionService.getElection(electionId),
        electionService.getRegistrationStatus(electionId).catch(() => ({isRegistrationOpen: false}))
      ]);
      
      // Single state update with both data sets
      setElection(electionData);
      setRegistrationStatus(registrationStatusData);
    } catch (error) {
      console.error('Error loading election:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleShowForm = useCallback(() => {
    setShowForm(true);
  }, []);

  const handleFormSuccess = useCallback(() => {
    setToast({message: 'Registered successfully! Your application is pending approval.', type: 'success'});
    setTimeout(() => {
      setToast(null);
      navigate('/');
    }, 1500);
  }, [navigate]);

  const handleFormCancel = useCallback(() => {
    navigate('/');
  }, [navigate]);

  if (loading) return <div className="loading">Loading...</div>;
  if (!election) return <div className="loading">Election not found</div>;
  if (user.role !== UserRole.Student) return <div className="loading">Access denied</div>;
  
  const canRegister = registrationStatus?.isRegistrationOpen || false;

  return (
    <div>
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
      <Navigation user={user} onLogout={onLogout} />
      <div className="container">
        {showForm ? (
          <CandidateRegistrationForm
            user={user}
            electionId={election.electionId}
            electionTitle={election.title}
            onSuccess={handleFormSuccess}
            onCancel={handleFormCancel}
          />
        ) : (
          <div className="card">
            <h2>Candidate Registration</h2>
            <h3>{election.title}</h3>
            
            <div className="election-info">
              <p><strong>Position:</strong> {election.position}</p>
              <p><strong>Department:</strong> {DepartmentNames[election.department]}</p>
              <p><strong>Election Period:</strong> {new Date(election.startDate).toLocaleDateString()} - {new Date(election.endDate).toLocaleDateString()}</p>
              <p><strong>Registration Status:</strong> {canRegister ? '✅ Open' : '❌ Closed'}</p>
            </div>

            {canRegister ? (
              <div className="text-center">
                <p className="mb-20">You can register as a candidate for this position.</p>
                <button
                  onClick={handleShowForm}
                  className="btn btn-primary"
                >
                  Register as Candidate
                </button>
              </div>
            ) : (
              <div className="alert alert-warning text-center">
                <p>Candidate registration is not currently open for this election.</p>
                <p>Please check back during the registration period.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}