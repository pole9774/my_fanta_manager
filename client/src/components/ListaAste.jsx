import { useNavigate } from "react-router";
import { Container, Button } from "react-bootstrap";

function ListaAste(props) {

  const navigate = useNavigate();

  return (
    <Container fluid>
      <Button onClick={() => navigate("/asta")}>
        Vai a pagina asta
      </Button>
    </Container>
  );
}

export { ListaAste };
