import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useTheme } from '../context/ThemeContext'
import { CATEGORIES, cap } from '../utils'

const nav = 'whitespace-nowrap text-muted transition hover:text-ink'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()

  return (
    <>
      <div className="bg-ink px-4 py-2 text-center text-[11px] uppercase tracking-[0.18em] text-bg">
        Free shipping on orders over ₹1,999 · New arrivals every week
      </div>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4">
          <Link to="/" className="font-display text-2xl font-semibold tracking-[0.22em]">OUTFITHUB</Link>

          <nav className="order-3 flex w-full gap-6 overflow-x-auto text-sm md:order-none md:w-auto">
            <Link to="/" className={nav}>Shop</Link>
            {CATEGORIES.map((c) => <Link key={c} to={`/?category=${c}`} className={nav}>{cap(c)}</Link>)}
          </nav>

          <div className="flex items-center gap-4 text-sm">
            {user?.role === 'admin' && <Link to="/admin" className={nav}>Admin</Link>}
            {user && <Link to="/orders" className={nav}>Orders</Link>}
            {user ? (
              <button className={nav} onClick={() => { logout(); navigate('/') }}>Logout</button>
            ) : (
              <>
                <Link to="/login" className={nav}>Sign in</Link>
                <Link to="/signup" className={nav}>Sign up</Link>
              </>
            )}
            <button onClick={toggle} className={nav} aria-label="Toggle dark mode">{dark ? '☀' : '☾'}</button>
            <Link to="/cart" className="font-medium">Bag{count > 0 && ` (${count})`}</Link>
          </div>
        </div>
      </header>
    </>
  )
}
