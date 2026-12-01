
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class DisciplinaDAO {

    public List<Disciplina> listar() throws SQLException {
        List<Disciplina> disciplinas = new ArrayList<>();

        String sql =
            "SELECT d.id_disciplina, d.nm_disciplina, " +
            "d.ds_disciplina, d.nr_carga_horaria, " +
            "GROUP_CONCAT(u.nm_usuario SEPARATOR ', ') AS professor " +
            "FROM TB_SGE_DISCIPLINA d " +
            "LEFT JOIN A_PROFESSOR_DISCIPLINA pd " +
            "ON d.id_disciplina = pd.id_disciplina " +
            "LEFT JOIN TB_SGE_PROFESSOR p " +
            "ON pd.id_professor = p.id_professor " +
            "LEFT JOIN TB_SGE_USUARIO u " +
            "ON p.id_professor = u.id_usuario " +
            "GROUP BY d.id_disciplina, d.nm_disciplina, " +
            "d.ds_disciplina, d.nr_carga_horaria " +
            "ORDER BY d.nm_disciplina";

        try (Connection conexao = ConnectionFactory.getConnection();
             PreparedStatement stmt = conexao.prepareStatement(sql);
             ResultSet resultado = stmt.executeQuery()) {

            while (resultado.next()) {
                Disciplina disciplina = new Disciplina(
                    resultado.getInt("id_disciplina"),
                    resultado.getString("nm_disciplina"),
                    resultado.getString("ds_disciplina"),
                    resultado.getInt("nr_carga_horaria"),
                    resultado.getString("professor")
                );

                disciplinas.add(disciplina);
            }
        }

        return disciplinas;
    }
}