// Optimized ElectionDetails.tsx with reduced re-renders, safe API calls, and clean structure
// --- FULL FILE STARTS HERE ---

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Card, CardContent, Button, 
  CircularProgress, Radio, RadioGroup, FormControlLabel, FormControl
} from '@mui/material';
import {
  ArrowBack, Warning, Schedule, HowToVote} from '@mui/icons-material';
import { electionService, candidateService, voteService, studentService } from '../services/api';
import Navigation from './Navigation';
import { getImageUrl, handleImageError } from '../utils/imageUtils';
import type { UserDto, ElectionDto, CandidateDto } from '../types/index';
import { ElectionStatus, DepartmentNames, UserRole } from '../types/index';

interface ElectionDetailsProps {
  user: UserDto;
  onLogout: () => void;
}

export default function ElectionDetails({ user, onLogout }: ElectionDetailsProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [election, setElection] = useState<ElectionDto | null>(null);
  const [candidates, setCandidates] = useState<CandidateDto[]>([]);
  const [studentData, setStudentData] = useState<any>(null);
  const [votingStatus, setVotingStatus] = useState<{ isVotingActive: boolean } | null>(null);
  const [canVote, setCanVote] = useState<{ canVote: boolean } | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [votedCandidate, setVotedCandidate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [voteResults, setVoteResults] = useState<any[]>([]);
  const [showVoteCounts, setShowVoteCounts] = useState(false);

  const loadedRef = useRef<Set<number>>(new Set());
  const loadingRef = useRef(false);

  const loadData = useCallback(async (electionId: number) => {
    if (loadedRef.current.has(electionId) || loadingRef.current) return;

    try {
      loadingRef.current = true;
      setLoading(true);
      setError(null);
      loadedRef.current.add(electionId);

      // Single API call to get all election details
      const detailsData = await electionService.getElectionDetails(electionId, user.userId);
      
      setElection(detailsData.election);
      setCandidates(detailsData.candidates);
      setVotingStatus(detailsData.votingStatus);
      
      if (user.role === UserRole.Student && detailsData.votingStatus.isVotingActive) {
        // Load additional student-specific data
        const studentInfo = await studentService.getStudentByUserId(user.userId);
        const [voteEligibility, studentVote] = await Promise.all([
          voteService.canVote(studentInfo.studentId, electionId).catch(() => ({ canVote: false })),
          voteService.getStudentVote(studentInfo.studentId, electionId).catch(() => null)
        ]);
        
        setStudentData(studentInfo);
        setCanVote(voteEligibility);
        if (studentVote?.candidateId) {
          setVotedCandidate(studentVote.candidateId);
        }
      }

    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load election data');
      loadedRef.current.delete(electionId);
    } finally {
      setLoading(false);
      loadingRef.current = false;
    }
  }, []);

  const handleViewVoteCounts = async () => {
    if (!election) return;
    
    try {
      const results = await voteService.getResults(election.electionId);
      setVoteResults(results);
      setShowVoteCounts(true);
    } catch (err: any) {
      setToast({message: err.response?.data?.message || 'Failed to load vote counts', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    }
  };

  useEffect(() => {
    if (id && !isNaN(Number(id))) {
      loadData(Number(id));
    }
  }, [id]);

  const handleVote = async () => {
    if (!selectedCandidate || !studentData || !election) {
      alert('Please select a candidate');
      return;
    }

    try {
      setVoting(true);
      console.log('Casting vote:', {
        electionId: election.electionId,
        candidateId: selectedCandidate,
        studentId: studentData.studentId
      });
      
      await voteService.castVote({
        electionId: election.electionId,
        candidateId: selectedCandidate,
        studentId: studentData.studentId
      });

      const votedCandidateName = candidates.find(c => c.candidateId === selectedCandidate)?.studentName;
      console.log('Vote cast successfully, setting voted candidate:', selectedCandidate);
      setToast({message: `Vote cast successfully for ${votedCandidateName}!`, type: 'success'});
      setVotedCandidate(selectedCandidate);
      
      const voteEligibility = await voteService.canVote(
        studentData.studentId,
        election.electionId
      );

      setCanVote(voteEligibility);
      setSelectedCandidate(null);
      
      setTimeout(() => setToast(null), 5000);
    } catch (err: any) {
      console.error('Vote casting error:', err);
      setToast({message: err.response?.data?.message || 'Failed to cast vote', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    } finally {
      setVoting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Box>
        <Navigation user={user} onLogout={onLogout} />
        <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
          <CircularProgress />
        </Container>
      </Box>
    );
  }

  if (error || !election) {
    return (
      <Box>
        <Navigation user={user} onLogout={onLogout} />
        <Container maxWidth="md" sx={{ py: 4 }}>
          <Box textAlign="center" py={8}>
            <Warning sx={{ fontSize: 80, color: 'error.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom>
              Access Denied
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              {error || 'Election not found'}
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate('/')}
              startIcon={<ArrowBack />}
            >
              Back to Dashboard
            </Button>
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <>
      <Navigation user={user} onLogout={onLogout} />
      
      {/* Toast Notification */}
      {toast && (
        <Box
          sx={{
            position: 'fixed',
            top: 20,
            right: 20,
            zIndex: 9999,
            minWidth: 300,
            bgcolor: toast.type === 'success' ? 'success.main' : 'error.main',
            color: 'white',
            p: 2,
            borderRadius: 1,
            boxShadow: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}
        >
          {toast.type === 'success' ? '✅' : '❌'}
          <Typography>{toast.message}</Typography>
          <Button
            size="small"
            onClick={() => setToast(null)}
            sx={{ color: 'white', minWidth: 'auto', p: 0.5 }}
          >
            ✕
          </Button>
        </Box>
      )}

      <Box sx={{ minHeight: '100vh', bgcolor: '#f8fafc' }}>
        <Container maxWidth="lg" sx={{ py: 4 }}>
          <Button
            onClick={() => {
              if (user.role === UserRole.Admin) navigate('/?tab=elections');
              else navigate('/');
            }}
            startIcon={<ArrowBack />}
            sx={{ 
              mb: 4,
              color: '#64748b',
              '&:hover': { bgcolor: '#f1f5f9' },
              borderRadius: 2
            }}
          >
            Back to Elections
          </Button>

          {/* Election Header */}
          <Card sx={{ 
            mb: 4, 
            borderRadius: 3,
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
            border: '1px solid #e2e8f0'
          }}>
            <CardContent sx={{ p: 4 }}>
              <Box textAlign="center" mb={4}>
                <Typography 
                  variant="h3" 
                  sx={{ 
                    fontWeight: 700,
                    color: '#1e293b',
                    mb: 1,
                    fontSize: { xs: '1.875rem', md: '2.25rem' },
                    textShadow: '0 1px 2px rgba(0, 0, 0, 0.1)'
                  }}
                >
                  {election.title}
                </Typography>
                <Typography 
                  variant="h5" 
                  sx={{ 
                    color: '#64748b',
                    fontWeight: 500,
                    mb: 1
                  }}
                >
                  {election.position} Election
                </Typography>
                <Box sx={{
                  display: 'inline-block',
                  bgcolor: '#e0f2fe',
                  color: '#0369a1',
                  px: 3,
                  py: 1,
                  borderRadius: 2,
                  fontSize: '0.875rem',
                  fontWeight: 600
                }}>
                  {DepartmentNames[election.department]} Department
                </Box>
              </Box>

              <Box 
                display="flex" 
                justifyContent="space-around" 
                textAlign="center"
                sx={{
                  flexDirection: { xs: 'column', md: 'row' },
                  gap: { xs: 3, md: 0 }
                }}
              >
                <Box>
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      fontWeight: 600,
                      color: '#374151',
                      mb: 2
                    }}
                  >
                    Voting Period
                  </Typography>
                  <Typography sx={{ color: '#6b7280', mb: 1 }}>
                    <strong>Starts:</strong> {formatDate(election.startDate)}
                  </Typography>
                  <Typography sx={{ color: '#6b7280', mb: 2 }}>
                    <strong>Ends:</strong> {formatDate(election.endDate)}
                  </Typography>
                  <Box>
                    {votingStatus?.isVotingActive ? (
                      <Box sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        bgcolor: '#dcfce7',
                        color: '#166534',
                        px: 3,
                        py: 1,
                        borderRadius: 2,
                        fontSize: '0.875rem',
                        fontWeight: 600
                      }}>
                        <Box sx={{ 
                          width: 8, 
                          height: 8, 
                          bgcolor: '#22c55e', 
                          borderRadius: '50%', 
                          mr: 1 
                        }} />
                        VOTING ACTIVE
                      </Box>
                    ) : (
                      <Box sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        bgcolor: '#f3f4f6',
                        color: '#6b7280',
                        px: 3,
                        py: 1,
                        borderRadius: 2,
                        fontSize: '0.875rem',
                        fontWeight: 600
                      }}>
                        <Box sx={{ 
                          width: 8, 
                          height: 8, 
                          bgcolor: '#9ca3af', 
                          borderRadius: '50%', 
                          mr: 1 
                        }} />
                        VOTING INACTIVE
                      </Box>
                    )}
                  </Box>
                </Box>

                {user.role === UserRole.Student && canVote && (
                  <Box>
                    <Typography 
                      variant="h6" 
                      sx={{ 
                        fontWeight: 600,
                        color: '#374151',
                        mb: 2
                      }}
                    >
                      Your Status
                    </Typography>
                    {canVote.canVote ? (
                      <Box sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        bgcolor: '#dcfce7',
                        color: '#166534',
                        px: 3,
                        py: 1,
                        borderRadius: 2,
                        fontSize: '0.875rem',
                        fontWeight: 600
                      }}>
                        ✓ ELIGIBLE TO VOTE
                      </Box>
                    ) : (
                      <Box sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        bgcolor: '#fef3c7',
                        color: '#92400e',
                        px: 3,
                        py: 1,
                        borderRadius: 2,
                        fontSize: '0.875rem',
                        fontWeight: 600
                      }}>
                        ⚠ ALREADY VOTED
                      </Box>
                    )}
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>

          {/* Admin Vote Monitoring Section */}
          {user.role === UserRole.Admin && candidates.length > 0 && (() => {
            const now = new Date();
            const endDate = new Date(election.endDate);
            const hasElectionEnded = now > endDate;
            return hasElectionEnded;
          })() && (
            <Card sx={{ 
              mb: 4,
              borderRadius: 3,
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              border: '1px solid #e2e8f0'
            }}>
              <CardContent sx={{ p: 4 }}>
                <Box textAlign="center" mb={4}>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 700,
                      color: '#1e293b',
                      mb: 1
                    }}
                  >
                    Election Results
                  </Typography>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      color: '#64748b',
                      fontSize: '1.125rem',
                      mb: 3
                    }}
                  >
                    View final vote counts for this completed election
                  </Typography>
                  
                  <Button
                    variant="contained"
                    size="large"
                    onClick={handleViewVoteCounts}
                    sx={{ 
                      px: 6, 
                      py: 2,
                      fontSize: '1.125rem',
                      fontWeight: 600,
                      borderRadius: 3,
                      bgcolor: '#3b82f6',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      '&:hover': {
                        bgcolor: '#2563eb',
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                      }
                    }}
                  >
                    View Final Vote Counts
                  </Button>
                </Box>

                {/* Vote Results Display */}
                {showVoteCounts && voteResults.length > 0 && (
                  <Box sx={{ mt: 4 }}>
                    <Typography 
                      variant="h5" 
                      sx={{ 
                        fontWeight: 600,
                        color: '#1e293b',
                        mb: 3,
                        textAlign: 'center'
                      }}
                    >
                      Final Vote Counts
                    </Typography>
                    
                    <Box sx={{ 
                      bgcolor: '#f8fafc',
                      borderRadius: 2,
                      p: 3,
                      border: '1px solid #e2e8f0'
                    }}>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                          <thead>
                            <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                              <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Rank</th>
                              <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>Candidate</th>
                              <th style={{ padding: '12px', textAlign: 'left', fontWeight: 600, color: '#374151' }}>College ID</th>
                              <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, color: '#374151' }}>Votes</th>
                              <th style={{ padding: '12px', textAlign: 'center', fontWeight: 600, color: '#374151' }}>Percentage</th>
                            </tr>
                          </thead>
                          <tbody>
                            {voteResults
                              .sort((a, b) => b.voteCount - a.voteCount)
                              .map((result, index) => {
                                const totalVotes = voteResults.reduce((sum, r) => sum + r.voteCount, 0);
                                const percentage = totalVotes > 0 ? ((result.voteCount / totalVotes) * 100).toFixed(1) : '0.0';
                                const isLeading = index === 0 && result.voteCount > 0;
                                
                                return (
                                  <tr 
                                    key={result.candidateId} 
                                    style={{ 
                                      borderBottom: '1px solid #f1f5f9',
                                      backgroundColor: isLeading ? '#f0fdf4' : 'white'
                                    }}
                                  >
                                    <td style={{ 
                                      padding: '12px', 
                                      fontWeight: isLeading ? 600 : 400,
                                      color: isLeading ? '#166534' : '#374151'
                                    }}>
                                      #{index + 1}
                                      {isLeading && <span style={{ marginLeft: '8px', fontSize: '0.875rem' }}>👑</span>}
                                    </td>
                                    <td style={{ 
                                      padding: '12px', 
                                      fontWeight: isLeading ? 600 : 500,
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
                                      fontWeight: 600,
                                      fontSize: '1.125rem',
                                      color: isLeading ? '#166534' : '#1f2937'
                                    }}>
                                      {result.voteCount}
                                    </td>
                                    <td style={{ 
                                      padding: '12px', 
                                      textAlign: 'center',
                                      fontWeight: 500,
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
                      
                      <Box sx={{ mt: 3, textAlign: 'center' }}>
                        <Typography variant="body2" sx={{ color: '#6b7280' }}>
                          Total Votes Cast: <strong>{voteResults.reduce((sum, r) => sum + r.voteCount, 0)}</strong>
                        </Typography>
                        <Button
                          variant="outlined"
                          size="small"
                          onClick={handleViewVoteCounts}
                          sx={{ mt: 2 }}
                        >
                          Refresh Counts
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                )}
                
                {showVoteCounts && voteResults.length === 0 && (
                  <Box sx={{ mt: 4, textAlign: 'center', py: 4 }}>
                    <Typography variant="body1" sx={{ color: '#6b7280' }}>
                      No votes have been cast yet for this election.
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}

          {/* Voting Section */}
          {votingStatus?.isVotingActive && candidates.length > 0 && user.role === UserRole.Student ? (
            <Card sx={{ 
              borderRadius: 3,
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              border: '1px solid #e2e8f0'
            }}>
              <CardContent sx={{ p: 4 }}>
                <Box textAlign="center" mb={4}>
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 700,
                      color: '#1e293b',
                      mb: 1
                    }}
                  >
                    Cast Your Vote
                  </Typography>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      color: '#64748b',
                      fontSize: '1.125rem'
                    }}
                  >
                    Select one candidate to vote for
                  </Typography>
                </Box>

                <FormControl fullWidth sx={{ mb: 4 }}>
                  <RadioGroup
                    value={selectedCandidate}
                    onChange={(e) => setSelectedCandidate(Number(e.target.value))}
                    sx={{ gap: 2 }}
                  >
                    {candidates.map(candidate => {
                      const isVoted = votedCandidate === candidate.candidateId;
                      const isSelected = selectedCandidate === candidate.candidateId;
                      return (
                        <Card 
                          key={candidate.candidateId}
                          sx={{ 
                            position: 'relative',
                            borderRadius: 3,
                            border: isVoted ? '2px solid #22c55e' : isSelected ? '2px solid #3b82f6' : '1px solid #e2e8f0',
                            bgcolor: isVoted ? '#f0fdf4' : isSelected ? '#eff6ff' : 'white',
                            boxShadow: isVoted || isSelected ? '0 10px 15px -3px rgb(0 0 0 / 0.1)' : '0 1px 3px 0 rgb(0 0 0 / 0.1)',
                            transition: 'all 0.2s ease-in-out',
                            cursor: canVote?.canVote ? 'pointer' : 'default',
                            '&:hover': canVote?.canVote ? {
                              transform: 'translateY(-2px)',
                              boxShadow: '0 10px 25px -3px rgb(0 0 0 / 0.1)'
                            } : {}
                          }}
                        >
                          {isVoted && (
                            <Box sx={{ 
                              position: 'absolute', 
                              top: -8, 
                              right: 16,
                              bgcolor: '#22c55e',
                              color: 'white',
                              px: 2,
                              py: 0.5,
                              borderRadius: 2,
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                              zIndex: 1
                            }}>
                              ✓ VOTED
                            </Box>
                          )}
                          
                          <CardContent sx={{ p: 3 }}>
                            <Box display="flex" alignItems="center" gap={3}>
                              <FormControlLabel
                                value={candidate.candidateId}
                                control={
                                  <Radio 
                                    sx={{
                                      '& .MuiSvgIcon-root': {
                                        fontSize: 24,
                                        color: isSelected ? '#3b82f6' : '#9ca3af'
                                      },
                                    }}
                                  />
                                }
                                disabled={!canVote?.canVote}
                                label=""
                                sx={{ m: 0 }}
                              />
                              
                              {/* Avatar Circle */}
                              <Box sx={{ 
                                width: 64, 
                                height: 64,
                                borderRadius: '50%',
                                overflow: 'hidden',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                                flexShrink: 0,
                                border: '3px solid white'
                              }}>
                                {candidate.candidateImagePath ? (
                                  <img
                                    src={getImageUrl(candidate.candidateImagePath)!}
                                    onError={handleImageError}
                                    style={{ 
                                      width: '100%', 
                                      height: '100%', 
                                      objectFit: 'cover'
                                    }}
                                  />
                                ) : (
                                  <Box sx={{
                                    width: '100%', 
                                    height: '100%',
                                    bgcolor: '#3b82f6',
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'center',
                                    color: 'white'
                                  }}>
                                    <Typography 
                                      variant="h5" 
                                      sx={{ 
                                        fontWeight: 700,
                                        fontSize: '1.5rem'
                                      }}
                                    >
                                      {candidate.studentName?.charAt(0).toUpperCase() || 'N'}
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                              
                              <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography 
                                  variant="h6" 
                                  sx={{ 
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    mb: 0.5,
                                    fontSize: '1.25rem'
                                  }}
                                >
                                  {candidate.studentName}
                                </Typography>
                                <Typography 
                                  variant="body2" 
                                  sx={{ 
                                    color: '#64748b',
                                    mb: 1,
                                    fontWeight: 500
                                  }}
                                >
                                  Student ID: {candidate.collegeId}
                                </Typography>
                                {candidate.slogan && (
                                  <Typography 
                                    sx={{ 
                                      color: '#3b82f6',
                                      fontStyle: 'italic',
                                      fontSize: '0.95rem',
                                      fontWeight: 500,
                                      mb: 1,
                                      lineHeight: 1.4
                                    }}
                                  >
                                    "{candidate.slogan}"
                                  </Typography>
                                )}
                                <Typography 
                                  variant="body2" 
                                  sx={{ 
                                    color: '#6b7280',
                                    lineHeight: 1.5,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden'
                                  }}
                                >
                                  {candidate.manifesto}
                                </Typography>
                              </Box>
                            </Box>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </RadioGroup>
                </FormControl>

                {canVote?.canVote && (
                  <Box textAlign="center">
                    <Button
                      variant="contained"
                      size="large"
                      disabled={!selectedCandidate || voting}
                      onClick={handleVote}
                      startIcon={voting ? <CircularProgress size={20} /> : <HowToVote />}
                      sx={{ 
                        px: 6, 
                        py: 2,
                        fontSize: '1.125rem',
                        fontWeight: 600,
                        borderRadius: 3,
                        bgcolor: '#3b82f6',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        '&:hover': {
                          bgcolor: '#2563eb',
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                        },
                        '&:disabled': {
                          bgcolor: '#9ca3af'
                        }
                      }}
                    >
                      {voting ? 'Submitting Vote...' : 'Submit Your Vote'}
                    </Button>
                    {selectedCandidate && (
                      <Typography 
                        variant="body1" 
                        sx={{ 
                          mt: 3,
                          color: '#64748b',
                          fontWeight: 500
                        }}
                      >
                        You are about to vote for: <strong style={{ color: '#1e293b' }}>
                          {candidates.find(c => c.candidateId === selectedCandidate)?.studentName}
                        </strong>
                      </Typography>
                    )}
                  </Box>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card sx={{ 
              borderRadius: 3,
              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
              border: '1px solid #e2e8f0'
            }}>
              <CardContent>
                <Box textAlign="center" py={8}>
                  <Schedule sx={{ fontSize: 80, color: '#9ca3af', mb: 2 }} />
                  <Typography 
                    variant="h4" 
                    sx={{ 
                      fontWeight: 600,
                      color: '#374151',
                      mb: 2
                    }}
                  >
                    {election.electionStatus === ElectionStatus.Upcoming ? 'Voting Not Started' : 
                     election.electionStatus === ElectionStatus.Completed ? 'Voting Ended' : 
                     candidates.length === 0 ? 'No Candidates Available' : 'Voting Information'}
                  </Typography>
                  <Typography 
                    variant="body1" 
                    sx={{ 
                      color: '#64748b',
                      mb: 4,
                      fontSize: '1.125rem'
                    }}
                  >
                    {election.electionStatus === ElectionStatus.Upcoming && 
                      `Voting starts on ${formatDate(election.startDate)}`}
                    {election.electionStatus === ElectionStatus.Completed && 
                      'This election has ended. Check results if available.'}
                    {election.electionStatus === ElectionStatus.Active && candidates.length === 0 &&
                      'No approved candidates are available for this election.'}
                    {user.role === UserRole.Admin && 'Admin view - monitoring election status.'}
                  </Typography>

                  {(election.electionStatus === ElectionStatus.Completed || election.resultsDeclared) && (
                    <Button
                      variant="contained"
                      onClick={() => navigate(`/results/${election.electionId}`)}
                      sx={{
                        px: 4,
                        py: 1.5,
                        fontSize: '1.125rem',
                        fontWeight: 600,
                        borderRadius: 3,
                        bgcolor: '#3b82f6',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                        '&:hover': {
                          bgcolor: '#2563eb',
                          boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                        }
                      }}
                    >
                      View Results
                    </Button>
                  )}
                </Box>
              </CardContent>
            </Card>
          )}
        </Container>
      </Box>
    </>
  );
}
