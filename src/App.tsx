import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import { DataProvider } from './context/DataContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { FestivalProvider } from './context/FestivalContext';
import AppRoutes from './routes/AppRoutes';
import './App.css';
import Toast from './components/common/Toast';
// import AIChatBot from './components/common/AIChatBot';
import GlobalFestivalBanner from './components/festival/GlobalFestivalBanner';
import SocketListener from './components/common/SocketListener';
import RouteTransitionLoader from './components/common/RouteTransitionLoader';


const SessionData: React.FC<{children:React.ReactNode}> = ({children}) => {
  const {user}=useAuth();
  return <DataProvider key={user?.id || 'anonymous'}>{children}</DataProvider>;
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <FestivalProvider>
        <BrowserRouter>
          <ToastProvider>
            <Toast />
            <AuthProvider>
              <SessionData>
                <SocketListener /> 
                <GlobalFestivalBanner />
                <AppRoutes />
                <RouteTransitionLoader />
              </SessionData>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </FestivalProvider>
    </ThemeProvider>
  );
};

export default App;