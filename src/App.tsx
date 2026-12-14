import { BrowserRouter, Route, Routes } from 'react-router';

import ProtectedRoute from './components/ProtectedRoute.tsx';
import Home from './Home.tsx';
import LeaderBoard from './LeaderBoard.tsx';
import Login from './Login.tsx';
import PlayScreen from './PlayScreen.tsx';
import PostPage from './PostPage.tsx';
import ProfilePage from './ProfilePage.tsx';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/home" element={<Home />} />
        <Route path="/playscreen" element={<PlayScreen />} />
        <Route path="/leaderboard" element={<LeaderBoard />} />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              {' '}
              {/* Kommer att skicka användaren tillbaka till login om de inte är inloggade */}
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:userId"
          element={
            <ProtectedRoute>
              {' '}
              <ProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/post/:postId"
          element={
            <ProtectedRoute>
              <PostPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
