import { Card } from "react-bootstrap";

function RigaGiocatore(props) {

  return (
    <Card>
      <Card.Body>
        <Card.Text>Id: {props.data.id}</Card.Text>
        <Card.Text>{props.data.nome}</Card.Text>
        <Card.Text>{props.data.squadra}</Card.Text>
        <Card.Text>{props.data.ruolo}</Card.Text>
        <Card.Text>Index: {props.data.index}</Card.Text>
      </Card.Body>
    </Card>
  );
}

export { RigaGiocatore };
