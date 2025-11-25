import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowBack, Warning, EmojiEvents, CheckCircle } from '@mui/icons-material';
import { electionService, voteService } from '../services/api';
import Navigation from './Navigation';
import { getImageUrl, handleImageError } from '../utils/imageUtils';
import type { UserDto, ElectionDto, VoteResultDto } from '../types/index';
import { DepartmentNames, UserRole } from '../types/index';

interface ResultsProps {
  user: UserDto;
  onLogout: () => void;
}

export default function Results({ user, onLogout }: ResultsProps) {
  const { electionId } = useParams<{ electionId: string }>();
  const navigate = useNavigate();
  const [election, setElection] = useState<ElectionDto | null>(null);
  const [results, setResults] = useState<VoteResultDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);
  const loadingRef = useRef(false);

  useEffect(() => {
    if (hasLoaded.current) return;
    if (electionId) {
      hasLoaded.current = true;
      loadElectionAndResults();
    }
  }, []);

  const loadElectionAndResults = useCallback(async () => {
    if (loadingRef.current || !electionId) return; // Prevent concurrent calls
    
    try {
      loadingRef.current = true;
      setLoading(true);
      
      // Load election and results in parallel
      const [electionData, resultsData] = await Promise.all([
        electionService.getElection(Number(electionId)),
        voteService.getResults(Number(electionId))
      ]);
      
      // Single state update with both data sets
      setElection(electionData);
      setResults(resultsData);
    } catch (err: any) {
      if (err.response?.status === 403) {
        setError('Results have not been declared yet by the admin.');
      } else {
        setError(err.response?.data?.message || 'Failed to load results');
      }
      console.error('Results error:', err);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, []);

  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleString();
  }, []);

  const getTotalVotes = useCallback(() => {
    return results.reduce((total, result) => total + result.voteCount, 0);
  }, [results]);

  const getWinner = useCallback(() => {
    if (results.length === 0) return null;
    return results.reduce((winner, current) => 
      current.voteCount > winner.voteCount ? current : winner
    );
  }, [results]);

  const getVotePercentage = useCallback((voteCount: number) => {
    const total = getTotalVotes();
    return total > 0 ? ((voteCount / total) * 100).toFixed(1) : '0.0';
  }, [getTotalVotes]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation user={user} onLogout={onLogout} />
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading results...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation user={user} onLogout={onLogout} />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <button
            onClick={() => navigate('/')}
            className="mb-6 flex items-center text-indigo-600 hover:text-indigo-800"
          >
            <ArrowBack sx={{ fontSize: 12, mr: 1 }} />
            Back to Dashboard
          </button>

          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-6 text-center">
            <div className="text-yellow-800 mb-4">
              <Warning sx={{ fontSize: 24, mx: 'auto' }} />
            </div>
            <h3 className="text-lg font-medium text-yellow-800 mb-2">Results Not Available</h3>
            <p className="text-yellow-700">{error}</p>
            {user.role === UserRole.Student && (
              <p className="text-yellow-700 mt-2 text-sm">
                Results will be visible once the admin declares them.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!election) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation user={user} onLogout={onLogout} />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <div className="text-red-800">Election not found</div>
          </div>
        </div>
      </div>
    );
  }

  const winner = getWinner();
  const totalVotes = getTotalVotes();

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Navigation user={user} onLogout={onLogout} />
      
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '12px 16px' }}>
        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            marginBottom: '12px',
            padding: '8px 16px',
            background: 'rgba(255, 255, 255, 0.95)',
            border: 'none',
            borderRadius: '8px',
            color: '#4f46e5',
            fontWeight: '600',
            cursor: 'pointer',
            fontSize: '14px'
          }}
        >
          <ArrowBack sx={{ fontSize: 16 }} />
          Back to Dashboard
        </button>

        {/* Election Header */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '12px',
          padding: '16px',
          marginBottom: '12px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              display: 'inline-block',
              padding: '8px 16px',
              background: 'linear-gradient(135deg, #667eea, #764ba2)',
              borderRadius: '50px',
              marginBottom: '12px'
            }}>
              <EmojiEvents style={{ color: 'white', fontSize: '24px' }} />
            </div>
            <h1 style={{
              fontSize: '1.8rem',
              fontWeight: '700',
              color: '#1e293b',
              marginBottom: '4px'
            }}>
              {election.title}
            </h1>
            <p style={{
              fontSize: '1rem',
              color: '#64748b',
              fontWeight: '500',
              marginBottom: '12px'
            }}>
              Official Election Results
            </p>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '8px',
              marginTop: '8px'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)',
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #0ea5e9'
              }}>
                <div style={{ color: '#0369a1', fontWeight: '600', fontSize: '12px', marginBottom: '2px' }}>Position</div>
                <div style={{ color: '#1e293b', fontWeight: '700', fontSize: '14px' }}>{election.position}</div>
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #22c55e'
              }}>
                <div style={{ color: '#166534', fontWeight: '600', fontSize: '12px', marginBottom: '2px' }}>Department</div>
                <div style={{ color: '#1e293b', fontWeight: '700', fontSize: '14px' }}>
                  {typeof election.department === 'string' 
                    ? election.department 
                    : DepartmentNames[election.department] || election.department}
                </div>
              </div>
              <div style={{
                background: 'linear-gradient(135deg, #fefbf3, #fef3c7)',
                padding: '8px',
                borderRadius: '8px',
                border: '1px solid #f59e0b'
              }}>
                <div style={{ color: '#92400e', fontWeight: '600', fontSize: '12px', marginBottom: '2px' }}>Voting Period</div>
                <div style={{ color: '#1e293b', fontWeight: '700', fontSize: '13px' }}>
                  {formatDate(election.startDate)} - {formatDate(election.endDate)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Congratulations Message for Winner */}
        {winner && winner.candidateUserId === user.userId && (
          <div style={{
            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
            borderRadius: '12px',
            padding: '12px',
            marginBottom: '8px',
            color: 'white',
            textAlign: 'center',
            boxShadow: '0 8px 20px rgba(251, 191, 36, 0.4)',
            border: '2px solid #fcd34d'
          }}>
            <div style={{
              display: 'inline-block',
              padding: '8px',
              background: 'rgba(255, 255, 255, 0.2)',
              borderRadius: '50%',
              marginBottom: '8px'
            }}>
              <CheckCircle style={{ fontSize: '32px' }} />
            </div>
            <h2 style={{
              fontSize: '1.5rem',
              fontWeight: '800',
              marginBottom: '6px',
              textShadow: '0 2px 4px rgba(0,0,0,0.2)'
            }}>
              🎊 Congratulations! You are the winner! 🎊
            </h2>
            <p style={{
              fontSize: '1rem',
              fontWeight: '500',
              opacity: 0.95,
              textShadow: '0 1px 2px rgba(0,0,0,0.1)'
            }}>
              You have successfully won the {election.position} position with {winner.voteCount} votes!
            </p>
          </div>
        )}

        {/* Winner Announcement */}
        {winner && (
          <div style={{
            background: 'linear-gradient(135deg, #10b981, #059669)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '8px',
            color: 'white',
            textAlign: 'center',
            boxShadow: '0 8px 20px rgba(16, 185, 129, 0.3)'
          }}>
            <div>
              <div style={{
                display: 'inline-block',
                padding: '8px',
                background: 'rgba(255, 255, 255, 0.2)',
                borderRadius: '50%',
                marginBottom: '8px'
              }}>
                <EmojiEvents style={{ fontSize: '32px' }} />
              </div>
              <h2 style={{
                fontSize: '1.3rem',
                fontWeight: '700',
                marginBottom: '4px'
              }}>
                🎉 WINNER 🎉
              </h2>
              <h3 style={{
                fontSize: '1.8rem',
                fontWeight: '800',
                marginBottom: '6px'
              }}>
                {winner.candidateName}
              </h3>
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '32px',
                flexWrap: 'wrap',
                marginTop: '24px'
              }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  padding: '16px 24px',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)'
                }}>
                  <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '4px' }}>College ID</div>
                  <div style={{ fontSize: '18px', fontWeight: '700' }}>{winner.collegeId}</div>
                </div>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  padding: '16px 24px',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)'
                }}>
                  <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '4px' }}>Votes Received</div>
                  <div style={{ fontSize: '18px', fontWeight: '700' }}>{winner.voteCount} ({getVotePercentage(winner.voteCount)}%)</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results Summary */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '12px',
          padding: '12px',
          marginBottom: '8px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{
            fontSize: '1.2rem',
            fontWeight: '700',
            color: '#1e293b',
            marginBottom: '8px',
            textAlign: 'center'
          }}>
            📊 Vote Summary
          </h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            textAlign: 'center'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
              borderRadius: '16px',
              padding: '24px',
              color: 'white',
              boxShadow: '0 8px 25px rgba(59, 130, 246, 0.3)'
            }}>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>{totalVotes}</div>
              <div style={{ fontSize: '14px', opacity: 0.9, fontWeight: '500' }}>Total Votes Cast</div>
            </div>
            <div style={{
              background: 'linear-gradient(135deg, #10b981, #059669)',
              borderRadius: '16px',
              padding: '24px',
              color: 'white',
              boxShadow: '0 8px 25px rgba(16, 185, 129, 0.3)'
            }}>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>{results.length}</div>
              <div style={{ fontSize: '14px', opacity: 0.9, fontWeight: '500' }}>Total Candidates</div>
            </div>
            <div style={{
              background: 'linear-gradient(135deg, #f59e0b, #d97706)',
              borderRadius: '16px',
              padding: '24px',
              color: 'white',
              boxShadow: '0 8px 25px rgba(245, 158, 11, 0.3)'
            }}>
              <div style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '8px' }}>
                {winner ? `${getVotePercentage(winner.voteCount)}%` : '0%'}
              </div>
              <div style={{ fontSize: '14px', opacity: 0.9, fontWeight: '500' }}>Winning Margin</div>
            </div>
          </div>
        </div>

        {/* Detailed Results */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '20px',
          padding: '32px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}>
          <h3 style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: '#1e293b',
            marginBottom: '32px',
            textAlign: 'center'
          }}>
            🏆 Detailed Results
          </h3>
          
          {results.length === 0 ? (
            <div style={{
              textAlign: 'center',
              color: '#64748b',
              padding: '60px 20px',
              background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
              borderRadius: '16px',
              border: '2px dashed #cbd5e1'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>📊</div>
              <p style={{ fontSize: '18px', fontWeight: '500' }}>No votes were cast in this election.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {results
                .sort((a, b) => b.voteCount - a.voteCount)
                .map((result, index) => {
                  const isWinner = index === 0;
                  return (
                    <div
                      key={result.candidateId}
                      style={{
                        border: isWinner ? '2px solid #10b981' : '1px solid #e2e8f0',
                        borderRadius: '16px',
                        padding: '24px',
                        background: isWinner 
                          ? 'linear-gradient(135deg, #ecfdf5, #d1fae5)' 
                          : 'linear-gradient(135deg, #ffffff, #f8fafc)',
                        boxShadow: isWinner 
                          ? '0 8px 25px rgba(16, 185, 129, 0.2)' 
                          : '0 4px 15px rgba(0, 0, 0, 0.05)',
                        transform: isWinner ? 'scale(1.02)' : 'scale(1)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '16px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <div style={{ position: 'relative' }}>
                            {result.candidateImagePath ? (
                              <img
                                src={getImageUrl(result.candidateImagePath)!}
                                onError={handleImageError}
                                style={{
                                  width: '48px',
                                  height: '48px',
                                  borderRadius: '50%',
                                  objectFit: 'cover',
                                  border: isWinner ? '3px solid #10b981' : '2px solid #e2e8f0',
                                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
                                }}
                              />
                            ) : (
                              <div style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '50%',
                                background: isWinner 
                                  ? 'linear-gradient(135deg, #10b981, #059669)' 
                                  : 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontSize: '16px',
                                fontWeight: '700',
                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)'
                              }}>
                                {result.candidateName?.charAt(0).toUpperCase() || 'C'}
                              </div>
                            )}
                            {isWinner && (
                              <div style={{
                                position: 'absolute',
                                top: '-4px',
                                right: '-4px',
                                width: '20px',
                                height: '20px',
                                borderRadius: '50%',
                                background: '#fbbf24',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '12px'
                              }}>
                                👑
                              </div>
                            )}
                          </div>
                          <div>
                            <h4 style={{
                              fontSize: '1.25rem',
                              fontWeight: '700',
                              color: '#1e293b',
                              marginBottom: '4px'
                            }}>
                              {result.candidateName}
                              {isWinner && (
                                <span style={{
                                  marginLeft: '12px',
                                  padding: '4px 12px',
                                  background: 'linear-gradient(135deg, #10b981, #059669)',
                                  color: 'white',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  borderRadius: '20px',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.5px'
                                }}>
                                  WINNER
                                </span>
                              )}
                            </h4>
                            <p style={{
                              fontSize: '14px',
                              color: '#64748b',
                              fontWeight: '500'
                            }}>
                              College ID: {result.collegeId}
                            </p>
                          </div>
                        </div>
                        
                        <div style={{ textAlign: 'right' }}>
                          <div style={{
                            fontSize: '2rem',
                            fontWeight: '800',
                            color: isWinner ? '#059669' : '#1e293b',
                            marginBottom: '4px'
                          }}>
                            {result.voteCount}
                          </div>
                          <div style={{
                            fontSize: '14px',
                            color: '#64748b',
                            fontWeight: '600'
                          }}>
                            {getVotePercentage(result.voteCount)}%
                          </div>
                        </div>
                      </div>
                      
                      {/* Enhanced Vote Percentage Bar */}
                      <div style={{
                        background: '#e2e8f0',
                        borderRadius: '10px',
                        height: '8px',
                        overflow: 'hidden',
                        position: 'relative'
                      }}>
                        <div
                          style={{
                            height: '100%',
                            borderRadius: '10px',
                            background: isWinner 
                              ? 'linear-gradient(90deg, #10b981, #059669)' 
                              : 'linear-gradient(90deg, #3b82f6, #1d4ed8)',
                            width: `${getVotePercentage(result.voteCount)}%`,
                            transition: 'width 1s ease-in-out',
                            boxShadow: isWinner 
                              ? '0 2px 8px rgba(16, 185, 129, 0.4)' 
                              : '0 2px 8px rgba(59, 130, 246, 0.4)'
                          }}
                        ></div>
                      </div>
                    </div>
                  );
                })
              }
            </div>
          )}
        </div>

        {/* Admin Note */}
        {user.role === UserRole.Admin && (
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
            <div className="text-blue-800 text-sm">
              <strong>Admin Note:</strong> These results are now public and visible to all students in this department.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}