
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ProfessorDAO {

    public List<Professor> listar() throws SQLException {
        List<Professor> professores = new ArrayList<>();

        String sql = """
            SELECT
                p.id_professor,
                u.nm_usuario AS nome,
                p.ds_titulacao AS titulacao,
                p.nr_carga_horaria AS carga_horaria
            FROM TB_SGE_PROFESSOR p
            INNER JOIN TB_SGE_USUARIO u
                ON p.id_professor = u.id_usuario
            ORDER BY u.nm_usuario
        """;

        try (Connection conexao = ConnectionFactory.getConnection();
             PreparedStatement stmt = conexao.prepareStatement(sql);
             ResultSet resultado = stmt.executeQuery()) {

            while (resultado.next()) {
                Professor professor = new Professor(
                    resultado.getInt("id_professor"),
                    resultado.getString("nome"),
                    resultado.getString("titulacao"),
                    resultado.getInt("carga_horaria")
                );

                professores.add(professor);
            }
        }

        return professores;
    }
}
