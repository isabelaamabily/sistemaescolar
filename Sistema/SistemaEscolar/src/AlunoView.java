
import java.sql.SQLException;
import java.util.List;

public class AlunoView {

    private final AlunoController controller;

    public AlunoView() {
        controller = new AlunoController();
    }

    public void exibirMenu() {
        System.out.println("\n===== ALUNOS =====");
        listarAlunos();
    }

    private void listarAlunos() {
        try {
            List<Aluno> alunos = controller.listarAlunos();

            if (alunos.isEmpty()) {
                System.out.println("Nenhum aluno encontrado.");
                return;
            }

            for (Aluno aluno : alunos) {
                System.out.println("----------------------");
                System.out.println("Código: " + aluno.getIdAluno());
                System.out.println("Nome: " + aluno.getNome());
                System.out.println("Situação: " + aluno.getSituacao());
            }

        } catch (SQLException erro) {
            System.out.println("Erro ao consultar alunos: "
                + erro.getMessage());
        }
    }
}
