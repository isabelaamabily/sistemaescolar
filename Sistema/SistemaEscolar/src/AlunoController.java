
import java.sql.SQLException;
import java.util.List;

public class AlunoController {

    private final AlunoDAO alunoDAO;

    public AlunoController() {
        this.alunoDAO = new AlunoDAO();
    }

    public List<Aluno> listarAlunos() throws SQLException {
        return alunoDAO.listar();
    }
}
