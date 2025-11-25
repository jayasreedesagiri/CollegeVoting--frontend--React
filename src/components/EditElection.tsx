import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Typography, Box, Card, CardContent, Button,
  TextField, FormControl, InputLabel, Select, MenuItem,
  Grid, Alert, CircularProgress
} from '@mui/material';
import { ArrowBack, Save } from '@mui/icons-material';
import { electionService } from '../services/api';
import Navigation from './Navigation';
import type { UserDto, ElectionDto, UpdateElectionDto } from '../types/index';
import { Department, DepartmentNames, ElectionStatus } from '../types/index';

interface EditElectionProps {
  user: UserDto;
  onLogout: () => void;
}

export default function EditElection({ user, onLogout }: EditElectionProps) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [election, setElection] = useState<ElectionDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null);
  const [formData, setFormData] = useState<UpdateElectionDto>({
    title: '',
    position: '',
    department: Department.CSE,
    startDate: '',
    endDate: '',
    registrationStart: '',
    registrationEnd: '',
    isActive: true,
    electionStatus: ElectionStatus.Upcoming
  });

  useEffect(() => {
    if (id && !isNaN(Number(id))) {
      loadElection(Number(id));
    }
  }, [id]);

  const loadElection = async (electionId: number) => {
    try {
      setLoading(true);
      const electionData = await electionService.getElection(electionId);
      setElection(electionData);
      
      // Format dates for input fields
      const formatDateForInput = (dateString: string) => {
        const date = new Date(dateString);
        return date.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM format
      };

      setFormData({
        title: electionData.title,
        position: electionData.position,
        department: electionData.department,
        startDate: formatDateForInput(electionData.startDate),
        endDate: formatDateForInput(electionData.endDate),
        registrationStart: formatDateForInput(electionData.registrationStart),
        registrationEnd: formatDateForInput(electionData.registrationEnd),
        isActive: electionData.isActive,
        electionStatus: electionData.electionStatus
      });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load election');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!election) return;

    try {
      setSaving(true);
      await electionService.updateElection(election.electionId, formData);
      setToast({message: 'Election updated successfully!', type: 'success'});
      setTimeout(() => {
        navigate('/?tab=elections');
      }, 2000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update election');
      setToast({message: err.response?.data?.message || 'Failed to update election', type: 'error'});
      setTimeout(() => setToast(null), 5000);
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof UpdateElectionDto, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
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

  if (error && !election) {
    return (
      <Box>
        <Navigation user={user} onLogout={onLogout} />
        <Container maxWidth="md" sx={{ py: 4 }}>
          <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
          <Button
            variant="contained"
            onClick={() => navigate('/?tab=elections')}
            startIcon={<ArrowBack />}
          >
            Back to Dashboard
          </Button>
        </Container>
      </Box>
    );
  }

  return (
    <Box>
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
      
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Button
          onClick={() => navigate('/?tab=elections')}
          startIcon={<ArrowBack />}
          sx={{ mb: 3 }}
        >
          Back to Dashboard
        </Button>

        <Card>
          <CardContent>
            <Typography variant="h4" gutterBottom>
              Edit Election
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 4 }}>
              Update election details and schedule
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            <Box component="form" onSubmit={handleSubmit}>
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Election Title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Position"
                    value={formData.position}
                    onChange={(e) => handleInputChange('position', e.target.value)}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth required>
                    <InputLabel>Department</InputLabel>
                    <Select
                      value={formData.department}
                      label="Department"
                      onChange={(e) => handleInputChange('department', e.target.value)}
                    >
                      {Object.entries(DepartmentNames).map(([key, name]) => (
                        <MenuItem key={key} value={Number(key)}>
                          {name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Registration Start"
                    type="datetime-local"
                    value={formData.registrationStart}
                    onChange={(e) => handleInputChange('registrationStart', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Registration End"
                    type="datetime-local"
                    value={formData.registrationEnd}
                    onChange={(e) => handleInputChange('registrationEnd', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Voting Start"
                    type="datetime-local"
                    value={formData.startDate}
                    onChange={(e) => handleInputChange('startDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Voting End"
                    type="datetime-local"
                    value={formData.endDate}
                    onChange={(e) => handleInputChange('endDate', e.target.value)}
                    InputLabelProps={{ shrink: true }}
                    required
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={formData.electionStatus}
                      label="Status"
                      onChange={(e) => handleInputChange('electionStatus', e.target.value)}
                    >
                      <MenuItem value={ElectionStatus.Upcoming}>Upcoming</MenuItem>
                      <MenuItem value={ElectionStatus.Active}>Active</MenuItem>
                      <MenuItem value={ElectionStatus.Completed}>Completed</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12}>
                  <Box display="flex" gap={2} justifyContent="flex-end">
                    <Button
                      variant="outlined"
                      onClick={() => navigate('/?tab=elections')}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={saving}
                      startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                    >
                      {saving ? 'Updating...' : 'Update Election'}
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </Box>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}