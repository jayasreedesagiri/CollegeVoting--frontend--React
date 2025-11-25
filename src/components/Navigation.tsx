import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, Button, IconButton, Menu, MenuItem,
  Box, Avatar, Chip
} from '@mui/material';
import { 
  Dashboard, AccountCircle, ExitToApp, CheckCircle 
} from '@mui/icons-material';
import type { UserDto } from '../types/index';
import { UserRole } from '../types/index';

interface NavigationProps {
  user: UserDto;
  onLogout: () => void;
}

export default function Navigation({ user, onLogout }: NavigationProps) {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const handleMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    onLogout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <AppBar position="static" elevation={1}>
      <Toolbar>
        {/* Logo and Title */}
        <Box display="flex" alignItems="center" flexGrow={1}>
          <CheckCircle sx={{ mr: 1 }} />
          <Box>
            <Typography variant="h6" component="div">
              College Voting Portal
            </Typography>
            <Typography variant="caption" color="inherit" sx={{ opacity: 0.8 }}>
              {user.role === UserRole.Admin ? 'Administrator Panel' : 'Student Portal'}
            </Typography>
          </Box>
        </Box>

        {/* Navigation Links */}
        <Box display="flex" alignItems="center" gap={2}>
          <Button
            color="inherit"
            startIcon={<Dashboard />}
            onClick={() => navigate('/')}
            sx={{ 
              bgcolor: isActive('/') ? 'rgba(255,255,255,0.1)' : 'transparent',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' }
            }}
          >
            Dashboard
          </Button>

          {/* User Menu */}
          <Box display="flex" alignItems="center" gap={1}>
            <Box textAlign="right" sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="body2">{user.userName}</Typography>
              <Chip 
                label={user.role === UserRole.Admin ? 'Administrator' : 'Student'}
                size="small"
                variant="outlined"
                sx={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)' }}
              />
            </Box>
            
            <IconButton
              size="large"
              onClick={handleMenu}
              color="inherit"
            >
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'rgba(255,255,255,0.2)' }}>
                <AccountCircle />
              </Avatar>
            </IconButton>
            
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem disabled>
                <Box>
                  <Typography variant="body2" fontWeight="bold">{user.userName}</Typography>
                  <Typography variant="caption" color="text.secondary">{user.email}</Typography>
                </Box>
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ExitToApp sx={{ mr: 1 }} />
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
}