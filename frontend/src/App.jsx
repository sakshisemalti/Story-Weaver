import { Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import Story from './components/Story';
import End from './components/End';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/story/:id" element={<Story />} />
      <Route path="/end/:id" element={<End />} />
    </Routes>
  );
}
