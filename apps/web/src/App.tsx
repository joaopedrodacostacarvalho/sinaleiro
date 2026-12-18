// import { Box, CircularProgress } from '@mui/material';
// import { Login } from './pages/Login';
// import { Home } from './pages/Home';
// import { useAuth } from './auth/useAuth';
import { MvpEncerrado } from './pages/MvpEncerrado';

function App() {

  /*
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress />
      </Box>
    )
  }

  return user ? <Home /> : <Login />*/
  return <MvpEncerrado />
}

export default App
