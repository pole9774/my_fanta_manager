import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Container, Button, Row, Col } from "react-bootstrap";
import API from "../API";

function ListaAste(props) {

  const navigate = useNavigate();

  const [aste, setAste] = useState([]);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const loadAste = async () => {
      try {
        const aste = await API.getAste();
        setAste(aste);
        setDirty(false);
      } catch {
        console.log("Error loading aste.");
      }
    };

    loadAste();
  }, [dirty]);

  return (
    <Container fluid>
      {
        aste.map((asta) => {
          return (
            <Row key={asta.id}>
              <Col>
                <Button onClick={() => navigate(`/aste/${asta.id}`)}>
                  {asta.id + " - " + asta.nome}
                </Button>
              </Col>
            </Row>
          );
        })
      }
    </Container>
  );
}

export { ListaAste };
