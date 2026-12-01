
import java.sql.SQLException;
import java.util.List;

public class AvaliacaoView {

    private final AvaliacaoController controller;

    public AvaliacaoView() {
        controller = new AvaliacaoController();
    }

    public void exibirMenu() {
        System.out.println("\n===== AVALIAÇÕES =====");
        listarAvaliacoes();
    }

    private void listarAvaliacoes() {
        try {
            List<Avaliacao> avaliacoes =
                controller.listarAvaliacoes();

            if (avaliacoes.isEmpty()) {
                System.out.println("Nenhuma avaliação encontrada.");
                return;
            }

            for (Avaliacao avaliacao : avaliacoes) {
                System.out.println("----------------------");
                System.out.println("Código: "
                    + avaliacao.getIdAvaliacao());
                System.out.println("Professor: "
                    + avaliacao.getIdProfessor());
                System.out.println("Nome: "
                    + avaliacao.getNome());
                System.out.println("Descrição: "
                    + avaliacao.getDescricao());
                System.out.println("Data: "
                    + avaliacao.getData());
            }

        } catch (SQLException erro) {
            System.out.println("Erro ao consultar avaliações: "
                + erro.getMessage());
        }
    }
}