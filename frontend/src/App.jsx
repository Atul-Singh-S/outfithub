import { Link, Route, Routes, useLocation } from 'react-router-dom'
import ChatPanel from './components/ChatPanel'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import Admin from './pages/Admin'
import Cart from './pages/Cart'
import ForgotPassword from './pages/ForgotPassword'
import Home from './pages/Home'
import Login from './pages/Login'
import Orders from './pages/Orders'
import ProductDetail from './pages/ProductDetail'
import ResetPassword from './pages/ResetPassword'
import Signup from './pages/Signup'

const AUTH_PATHS = new Set(['/login', '/signup', '/forgot-password', '/reset-password'])

function NotFound() {
  return (
    <div className="py-20 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-2 text-5xl">Page not <em className="italic">found</em></h1>
      <p className="mt-3 text-muted">The page you're looking for doesn't exist or has moved.</p>
      <Link to="/" className="btn btn-primary mt-6">Back to the shop</Link>
    </div>
  )
}

export default function App() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const isAuth = AUTH_PATHS.has(pathname)
  const bgImage = isAuth ? '/auth-bg.jpg' : '/bg.jpg'
  return (
    <div className="relative flex min-h-screen flex-col">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `linear-gradient(rgba(18, 14, 10, 0.42), rgba(18, 14, 10, 0.56)), url('${bgImage}')` }}
      />
      <Navbar />
      <main
        className={`mx-auto w-full max-w-7xl flex-1 ${
          isAuth
            ? 'flex items-center justify-center px-4 py-8'
            : 'my-6 rounded-3xl border border-line/70 bg-bg/85 p-6 shadow-2xl backdrop-blur-md md:p-10'
        }`}
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/product/:id" element={<ProductDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/cart" element={<ProtectedRoute><Cart /></ProtectedRoute>} />
          <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="mt-auto border-t border-line bg-bg/90 py-10 text-center backdrop-blur">
        <p className="font-display text-xl tracking-[0.22em]">OUTFITHUB</p>
        <p className="mt-2 text-xs text-muted">© {new Date().getFullYear()} OutfitHub. Made in Bengaluru.</p>
      </footer>
      {user && <ChatPanel key={user.id} />}
    </div>
  )
}
