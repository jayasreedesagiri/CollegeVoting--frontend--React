import { useState, useEffect } from 'react';
import { 
  Container, Typography, Box, TextField, Button, Alert, 
  FormControl, InputLabel, Select, MenuItem, Card, CardContent,
  CircularProgress
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { candidateService, studentService } from '../services/api';
import type { UserDto } from '../types/index';
import { DepartmentNames } from '../types/index';

interface CandidateRegistrationFormProps {
  user: UserDto;
  electionId: number;
  electionTitle: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const positions = [
  'President',
  'Vice President',
  'Secretary',
  'Treasurer',
  'Cultural Secretary',
  'Sports Secretary'
];

export default function CandidateRegistrationForm({ 
  user, 
  electionId, 
  electionTitle, 
  onSuccess, 
  onCancel 
}: CandidateRegistrationFormProps) {
  const [formData, setFormData] = useState({
    position: '',
    manifesto: '',
    slogan: ''
  });
  const [studentData, setStudentData] = useState<any>(null);
  const [candidateImage, setCandidateImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStudent, setLoadingStudent] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const fetchStudentData = async () => {
      try {
        const studentInfo = await studentService.getStudentByUserId(user.userId);
        setStudentData(studentInfo);
      } catch (err) {
        setError('Failed to load student information');
      } finally {
        setLoadingStudent(false);
      }
    };
    fetchStudentData();
  }, [user.userId]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size must be less than 5MB');
        return;
      }
      
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file');
        return;
      }

      setCandidateImage(file);
      const reader = new FileReader();
      reader.onload = (e) => setImagePreview(e.target?.result as string);
      reader.readAsDataURL(file);
      setError(null);
    }
  };

  const validateForm = () => {
    if (!formData.position) {
      setError('Please select a position');
      return false;
    }
    if (formData.manifesto.length < 50) {
      setError('Manifesto must be at least 50 characters long');
      return false;
    }
    if (!candidateImage) {
      setError('Please upload a candidate image');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    try {
      const formDataToSend = new FormData();
      if (!studentData?.studentId) {
        setError('Student information not loaded. Please refresh the page.');
        return;
      }
      formDataToSend.append('StudentId', studentData.studentId.toString());
      formDataToSend.append('ElectionId', electionId.toString());
      formDataToSend.append('Position', formData.position);
      formDataToSend.append('Manifesto', formData.manifesto);
      formDataToSend.append('Slogan', formData.slogan);
      if (candidateImage) {
        formDataToSend.append('candidateImage', candidateImage);
      }

      await candidateService.registerCandidate(formDataToSend);
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to register as candidate');
    } finally {
      setLoading(false);
    }
  };

  if (loadingStudent) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (success) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h4" color="success.main" gutterBottom>
              Registration Submitted!
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Your candidate registration has been submitted for approval. 
              You will be notified once the admin reviews your application.
            </Typography>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Card>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" gutterBottom>
            Register as Candidate
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Election: {electionTitle}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { md: '1fr 1fr' } }}>
              <Box>
                <TextField
                  fullWidth
                  label="Name"
                  value={studentData?.userName || ''}
                  sx={{ mb: 3 }}
                />
                
                <TextField
                  fullWidth
                  label="College ID"
                  value={studentData?.collegeId || ''}
                  sx={{ mb: 3 }}
                />
                
                <TextField
                  fullWidth
                  label="Department"
                  value={studentData ? DepartmentNames[studentData.department as keyof typeof DepartmentNames] : ''}
                  sx={{ mb: 3 }}
                />
                
                <TextField
                  fullWidth
                  label="Year"
                  value={studentData ? `${studentData.year} Year` : ''}
                  sx={{ mb: 3 }}
                />

                <FormControl fullWidth sx={{ mb: 3 }}>
                  <InputLabel>Position *</InputLabel>
                  <Select
                    value={formData.position}
                    label="Position *"
                    onChange={(e) => handleInputChange('position', e.target.value)}
                  >
                    {positions.map((position) => (
                      <MenuItem key={position} value={position}>
                        {position}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>

              <Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Candidate Image *
                  </Typography>
                  <Button
                    variant="outlined"
                    component="label"
                    startIcon={<PhotoCamera />}
                    fullWidth
                    sx={{ mb: 2, py: 2 }}
                  >
                    Upload Image
                    <input
                      type="file"
                      hidden
                      accept="image/*"
                      onChange={handleImageChange}
                    />
                  </Button>
                  {imagePreview && (
                    <Box sx={{ textAlign: 'center' }}>
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{
                          maxWidth: '200px',
                          maxHeight: '200px',
                          borderRadius: '8px',
                          objectFit: 'cover'
                        }}
                      />
                    </Box>
                  )}
                </Box>

                <TextField
                  fullWidth
                  label="Slogan (Optional)"
                  value={formData.slogan}
                  onChange={(e) => handleInputChange('slogan', e.target.value)}
                  placeholder="Your campaign slogan..."
                  sx={{ mb: 3 }}
                />
              </Box>
            </Box>

            <TextField
              fullWidth
              label="Manifesto *"
              multiline
              rows={6}
              value={formData.manifesto}
              onChange={(e) => handleInputChange('manifesto', e.target.value)}
              placeholder="Describe your vision, goals, and what you plan to achieve if elected... (minimum 50 characters)"
              helperText={`${formData.manifesto.length}/50 characters minimum`}
              sx={{ mb: 4 }}
            />

            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant="outlined"
                onClick={onCancel}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                startIcon={loading && <CircularProgress size={20} />}
              >
                {loading ? 'Submitting...' : 'Submit Registration'}
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
}