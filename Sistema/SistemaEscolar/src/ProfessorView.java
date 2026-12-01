
import java.sql.SQLException;
import java.util.List;

public class ProfessorView {

    private final ProfessorController controller;

    public ProfessorView() {
        controller = new ProfessorController();
    }

    public void exibirMenu() {
        System.out.println("\n===== PROFESSORES =====");
        listarProfessores();
    }

    private void listarProfessores() {
        try {
            List<Professor> professores =
                controller.listarProfessores();

            if (professores.isEmpty()) {
                System.out.println("Nenhum professor encontrado.");
                return;
            }

            for (Professor professor : professores) {
                System.out.println("----------------------");
                System.out.println("Código: "
                    + professor.getIdProfessor());
                System.out.println("Nome: "
                    + professor.getNome());
                System.out.println("Titulação: "
                    + professor.getTitulacao());
                System.out.println("Carga horária: "
                    + professor.getCargaHoraria());
            }

        } catch (SQLException erro) {
            System.out.println("Erro ao consultar professores: "
                + erro.getMessage());
        }
    }
}