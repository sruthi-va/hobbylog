import { Clock, Heart, Settings } from 'lucide-react'
import './App.css'

function App() {
  return (
    <main className="app">
      <div className="icon-test">
        <div className="icon-row">
          <Clock size={40} />
          <Heart size={40} />
          <Settings size={40} />
        </div>

        <h1>Hobbylog is working!</h1>
        <p>Icons are ready.</p>
      </div>
    </main>
  )
}

export default App