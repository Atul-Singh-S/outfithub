import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errMsg } from '../api/client'
import Spinner from '../components/Spinner'
import { cap, money } from '../utils'

const COLORS = {
  placed: 'bg-accent/15 text-accent',
  shipped: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  delivered: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
}

export default function Orders() {
  const [orders, setOrders] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    api.get('/orders').then((r) => setOrders(r.data)).catch((e) => setError(errMsg(e)))
  }, [])
  useEffect(load, [load])

  const cancel = async (id) => {
    if (!window.confirm('Cancel this order?')) return
    try { await api.put(`/orders/${id}/cancel`); load() } catch (e) { setError(errMsg(e)) }
  }

  if (!orders && !error) return <Spinner />

  return (
    <div className="space-y-4">
      <h1 className="text-4xl md:text-5xl">My <em className="italic">orders</em></h1>
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{error}</p>}
      {orders?.length === 0 && (
        <p className="py-10 text-center text-muted">No orders yet. <Link to="/" className="text-ink underline">Go shopping</Link></p>
      )}
      {orders?.map((o) => (
        <div key={o.id} className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm text-muted">Order #{o.id.slice(-6).toUpperCase()} · {new Date(o.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</p>
              <p className="font-display text-2xl">{money(o.total)}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${COLORS[o.status]}`}>{cap(o.status)}</span>
              {o.status === 'placed' && <button className="btn btn-outline !py-1 text-red-600" onClick={() => cancel(o.id)}>Cancel</button>}
            </div>
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {o.items.map((i, idx) => (
              <li key={idx} className="flex justify-between py-2"><span>{i.name} ({i.size}/{i.color}) × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Ship to: {o.shipping_address}</p>
        </div>
      ))}
    </div>
  )
}
