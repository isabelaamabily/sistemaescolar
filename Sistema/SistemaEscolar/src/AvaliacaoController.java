
import java.sql.SQLException;
import java.util.List;

public class AvaliacaoController {

    private final AvaliacaoDAO avaliacaoDAO;

    public AvaliacaoController() {
        avaliacaoDAO = new AvaliacaoDAO();
    }

    public List<Avaliacao> listarAvaliacoes()
            throws SQLException {
        return avaliacaoDAO.listar();
    }
}
