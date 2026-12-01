
import java.sql.SQLException;
import java.util.List;

public class ProfessorController {

    private final ProfessorDAO professorDAO;

    public ProfessorController() {
        professorDAO = new ProfessorDAO();
    }

    public List<Professor> listarProfessores() throws SQLException {
        return professorDAO.listar();
    }
}
