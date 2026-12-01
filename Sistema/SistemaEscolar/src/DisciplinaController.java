
import java.sql.SQLException;
import java.util.List;

public class DisciplinaController {

    private final DisciplinaDAO disciplinaDAO;

    public DisciplinaController() {
        disciplinaDAO = new DisciplinaDAO();
    }

    public List<Disciplina> listarDisciplinas()
            throws SQLException {
        return disciplinaDAO.listar();
    }
}