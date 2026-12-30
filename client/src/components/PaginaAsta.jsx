import { useNavigate } from "react-router";
import { Button, Container } from "react-bootstrap";
import { ListaGiocatori } from "./ListaGiocatori";
import GIOCATORI from "../giocatori";

function PaginaAsta(props) {

  const navigate = useNavigate();

  return (
    <Container fluid>
      <Button onClick={() => navigate("/")}>
        Torna a lista aste
      </Button>
      <ListaGiocatori giocatori={GIOCATORI} />
    </Container>
  );
}

export { PaginaAsta };
