import { Container } from "react-bootstrap";
import { RigaGiocatore } from "./RigaGiocatore";

function ListaGiocatori(props) {

  return (
    <Container fluid>
      {
        props.giocatori.map((giocatore) => <RigaGiocatore data={giocatore} key={giocatore.id} />)
      }
    </Container>
  );
}

export { ListaGiocatori };
