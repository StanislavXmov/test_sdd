import { createRoot } from 'react-dom/client'
import './style.css'

function readActivationLink() {
  let token = ''
  if (location.pathname === '/activate' || location.pathname === '/activate/') {
    token = new URLSearchParams(location.hash.slice(1)).get('token') ?? ''
    history.replaceState(null, '', '/activate')
  }
  return () => {
    const value = token
    token = ''
    return value
  }
}

// Router history must never observe the original fragment.
const takeToken = readActivationLink()
window.addEventListener('pagehide', takeToken, { once: true })
void import('@app/providers').then(({ Providers }) => {
  createRoot(document.getElementById('root')!).render(<Providers takeToken={takeToken} />)
})
