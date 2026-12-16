import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/client'
import { useAuth } from './AuthContext'

const CartContext = createContext()
export const useCart = () => useContext(CartContext)

const EMPTY = { items: [], total: 0 }

export function CartProvider({ children }) {
  const { user } = useAuth()
  const [cart, setCart] = useState(EMPTY)

  const refresh = useCallback(async () => {
    if (!user) return setCart(EMPTY)
    try { setCart((await api.get('/cart')).data) } catch (e) { setCart(EMPTY) }
  }, [user])

  useEffect(() => { refresh() }, [refresh])

  const add = async (item) => setCart((await api.post('/cart/items', item)).data)
  const setQuantity = async (id, quantity) => setCart((await api.put(`/cart/items/${id}`, { quantity })).data)
  const remove = async (id) => setCart((await api.delete(`/cart/items/${id}`)).data)

  const count = cart.items.reduce((n, i) => n + i.quantity, 0)

  return (
    <CartContext.Provider value={{ cart, count, add, setQuantity, remove, refresh }}>{children}</CartContext.Provider>
  )
}
