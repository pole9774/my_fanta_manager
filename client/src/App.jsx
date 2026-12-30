import "./App.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import { Container } from 'react-bootstrap';
import { Route, Routes } from 'react-router';
import { ListaAste } from "./components/ListaAste";
import { PaginaAsta } from "./components/PaginaAsta";

function App() {

  return (
    <Container fluid>
      <Routes>
        <Route path="/" element={<ListaAste />} />
        <Route path="/aste/:asta_id" element={<PaginaAsta />} />
      </Routes>
    </Container>
  );
}

export default App;
