export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export const CATEGORIES = ['men', 'women', 'kids', 'accessories']
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '')
