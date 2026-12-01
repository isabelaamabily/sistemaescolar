
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class AlunoDAO {

    public List<Aluno> listar() throws SQLException {
        List<Aluno> alunos = new ArrayList<>();

        String sql = """
            SELECT
                a.id_aluno,
                u.nm_usuario AS nome,
                a.st_aluno AS situacao
            FROM TB_SGE_ALUNO a
            INNER JOIN TB_SGE_USUARIO u
                ON a.id_aluno = u.id_usuario
            ORDER BY u.nm_usuario
        """;

        try (Connection conexao = ConnectionFactory.getConnection();
             PreparedStatement stmt = conexao.prepareStatement(sql);
             ResultSet resultado = stmt.executeQuery()) {

            while (resultado.next()) {
                Aluno aluno = new Aluno(
                    resultado.getInt("id_aluno"),
                    resultado.getString("nome"),
                    resultado.getString("situacao")
                );

                alunos.add(aluno);
            }
        }

        return alunos;
    }
}
