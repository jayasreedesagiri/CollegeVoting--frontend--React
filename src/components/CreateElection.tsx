import { useState, useCallback } from 'react';
import {
  Card, CardContent, TextField, Button, Typography, Box, Alert,
  Grid, FormControl, InputLabel, Select, MenuItem, CircularProgress
} from '@mui/material';
import {
  Add, Business, Schedule, HowToVote
} from '@mui/icons-material';
import { electionService } from '../services/api';
import type { CreateElectionDto } from '../types/index';
import { Department, DepartmentNames } from '../types/index';

interface CreateElectionProps {
  onElectionCreated: () => void;
}

export default function CreateElection({ onElectionCreated }: CreateElectionProps) {
  const [formData, setFormData] = useState<CreateElectionDto>({
    title: '',
    position: '',
    department: Department.CSE,
    startDate: '',
    endDate: '',
    registrationStart: '',
    registrationEnd: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validation
    if (!formData.title || !formData.position) {
      setError('Please fill in all required fields');
      return;
    }

    const regStart = new Date(formData.registrationStart);
    const regEnd = new Date(formData.registrationEnd);
    const voteStart = new Date(formData.startDate);
    const voteEnd = new Date(formData.endDate);

    if (regStart >= regEnd) {
      setError('Registration end must be after registration start');
      return;
    }

    if (regEnd >= voteStart) {
      setError('Voting start must be after registration end (approval period needed)');
      return;
    }

    if (voteStart >= voteEnd) {
      setError('Voting end must be after voting start');
      return;
    }

    try {
      setLoading(true);
      await electionService.createElection(formData);
      setSuccess(true);
      setFormData({
        title: '',
        position: '',
        department: Department.CSE,
        startDate: '',
        endDate: '',
        registrationStart: '',
        registrationEnd: ''
      });
      onElectionCreated();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create election');
    } finally {
      setLoading(false);
    }
  }, [formData, onElectionCreated]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'department' ? Number(value) : value
    }));
  }, []);

  return (
    <Card>
      <CardContent>
        <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Add color="primary" />
          Create New Election
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 4 }}>
          Set up a new election with registration and voting periods
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 3 }}>
            Election created successfully!
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          {/* Basic Information */}
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <HowToVote color="primary" />
            Election Details
          </Typography>
          
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Election Title *"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g., Student Council President Election 2024"
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Position *"
                name="position"
                value={formData.position}
                onChange={handleChange}
                placeholder="e.g., President, Vice President, Secretary"
                required
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth required>
                <InputLabel>Department *</InputLabel>
                <Select
                  name="department"
                  value={formData.department}
                  onChange={(e) => setFormData(prev => ({ ...prev, department: Number(e.target.value) as Department }))}
                  label="Department *"
                >
                  {Object.entries(DepartmentNames).map(([key, name]) => (
                    <MenuItem key={key} value={key}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Business fontSize="small" />
                        {name}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {/* Timeline */}
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Schedule color="info" />
            Election Timeline
          </Typography>
          
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Registration Start *"
                name="registrationStart"
                type="datetime-local"
                value={formData.registrationStart}
                onChange={handleChange}
                required
                InputLabelProps={{ shrink: true }}
                helperText="When students can start registering as candidates"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Registration End *"
                name="registrationEnd"
                type="datetime-local"
                value={formData.registrationEnd}
                onChange={handleChange}
                required
                InputLabelProps={{ shrink: true }}
                helperText="When candidate registration closes"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Voting Start *"
                name="startDate"
                type="datetime-local"
                value={formData.startDate}
                onChange={handleChange}
                required
                InputLabelProps={{ shrink: true }}
                helperText="When voting begins (after approval period)"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Voting End *"
                name="endDate"
                type="datetime-local"
                value={formData.endDate}
                onChange={handleChange}
                required
                InputLabelProps={{ shrink: true }}
                helperText="When voting closes"
              />
            </Grid>
          </Grid>



          <Box display="flex" gap={2}>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <Add />}
              sx={{ flex: 1 }}
            >
              {loading ? 'Creating Election...' : 'Create Election'}
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => setFormData({
                title: '',
                position: '',
                department: Department.CSE,
                startDate: '',
                endDate: '',
                registrationStart: '',
                registrationEnd: ''
              })}
            >
              Reset
            </Button>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}