import { Routes, Route } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout.jsx'
import AppLayout from './layouts/AppLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Landing from './pages/Landing.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Dashboard from './pages/Dashboard.jsx'
import CreatePoll from './pages/CreatePoll.jsx'
import MyPolls from './pages/MyPolls.jsx'
import PublicVote from './pages/PublicVote.jsx'
import LiveResults from './pages/LiveResults.jsx'
import PollAnalytics from './pages/PollAnalytics.jsx'
import Presentation from './pages/Presentation.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/p/:slug" element={<PublicVote />} />
        <Route path="/p/:slug/results" element={<LiveResults />} />
        <Route path="/p/:slug/present" element={<Presentation />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route
        path="/dashboard"
        element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>}
      />
      <Route
        path="/create"
        element={<ProtectedRoute><AppLayout><CreatePoll /></AppLayout></ProtectedRoute>}
      />
      <Route
        path="/polls"
        element={<ProtectedRoute><AppLayout><MyPolls /></AppLayout></ProtectedRoute>}
      />
      <Route
        path="/polls/:slug/analytics"
        element={<ProtectedRoute><AppLayout><PollAnalytics /></AppLayout></ProtectedRoute>}
      />
    </Routes>
  )
}