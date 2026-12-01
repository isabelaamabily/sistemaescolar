
import java.sql.SQLException;
import java.util.List;

public class DisciplinaView {

    private final DisciplinaController controller;

    public DisciplinaView() {
        controller = new DisciplinaController();
    }

    public void exibirMenu() {
        System.out.println("\n===== DISCIPLINAS =====");
        listarDisciplinas();
    }

    private void listarDisciplinas() {
        try {
            List<Disciplina> disciplinas =
                controller.listarDisciplinas();

            if (disciplinas.isEmpty()) {
                System.out.println("Nenhuma disciplina encontrada.");
                return;
            }

            for (Disciplina disciplina : disciplinas) {
                System.out.println("----------------------");
                System.out.println("Código: "
                    + disciplina.getIdDisciplina());
                System.out.println("Nome: "
                    + disciplina.getNome());
                System.out.println("Descrição: "
                    + disciplina.getDescricao());
                System.out.println("Carga horária: "
                    + disciplina.getCargaHoraria());
                System.out.println("Professor: "
                    + disciplina.getProfessor());
            }

        } catch (SQLException erro) {
            System.out.println("Erro ao consultar disciplinas: "
                + erro.getMessage());
        }
    }
}