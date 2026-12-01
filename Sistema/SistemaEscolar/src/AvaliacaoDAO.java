
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class AvaliacaoDAO {

    public List<Avaliacao> listar() throws SQLException {
        List<Avaliacao> avaliacoes = new ArrayList<>();

        String sql = """
            SELECT
                id_avaliacao,
                id_professor,
                nm_avaliacao,
                ds_avaliacao,
                dt_avaliacao
            FROM TB_SGE_AVALIACAO
            ORDER BY dt_avaliacao DESC
        """;

        try (Connection conexao = ConnectionFactory.getConnection();
             PreparedStatement stmt = conexao.prepareStatement(sql);
             ResultSet resultado = stmt.executeQuery()) {

            while (resultado.next()) {
                Avaliacao avaliacao = new Avaliacao(
                    resultado.getInt("id_avaliacao"),
                    resultado.getInt("id_professor"),
                    resultado.getString("nm_avaliacao"),
                    resultado.getString("ds_avaliacao"),
                    resultado.getDate("dt_avaliacao")
                );

                avaliacoes.add(avaliacao);
            }
        }

        return avaliacoes;
    }
}
