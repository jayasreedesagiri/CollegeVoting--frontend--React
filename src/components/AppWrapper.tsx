import { useEffect, memo } from 'react';
import { useLocation } from 'react-router-dom';


interface AppWrapperProps {
  children: React.ReactNode;
  user: any;
}

function AppWrapper({ children, user }: AppWrapperProps) {
  const location = useLocation();

  useEffect(() => {
    document.body.style.overflow = 'auto';
    
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [user, location.pathname]);

  return <>{children}</>;
}

export default memo(AppWrapper);