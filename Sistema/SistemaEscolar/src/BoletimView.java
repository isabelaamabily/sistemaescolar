
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class BoletimView {

    public void exibirBoletim() {

        String sql = """
            SELECT
                a.nm_avaliacao,
                n.vl_nota,
                n.dt_registro
            FROM TB_SGE_NOTA n
            INNER JOIN TB_SGE_AVALIACAO a
                ON n.id_avaliacao = a.id_avaliacao
            ORDER BY a.dt_avaliacao DESC
        """;

        try (Connection conexao = ConnectionFactory.getConnection();
             PreparedStatement stmt = conexao.prepareStatement(sql);
             ResultSet resultado = stmt.executeQuery()) {

            double soma = 0;
            int quantidade = 0;

            System.out.println("\n===== BOLETIM =====");

            while (resultado.next()) {
                String avaliacao =
                    resultado.getString("nm_avaliacao");

                double nota = resultado.getDouble("vl_nota");

                System.out.println("----------------------");
                System.out.println("Avaliação: " + avaliacao);
                System.out.println("Nota: " + nota);
                System.out.println("Data: "
                    + resultado.getDate("dt_registro"));

                soma += nota;
                quantidade++;
            }

            if (quantidade == 0) {
                System.out.println("Nenhuma nota encontrada.");
                return;
            }

            double media = soma / quantidade;

            System.out.printf("Média das notas: %.2f%n", media);

        } catch (SQLException erro) {
            System.out.println("Erro ao consultar boletim: "
                + erro.getMessage());
        }
    }
}