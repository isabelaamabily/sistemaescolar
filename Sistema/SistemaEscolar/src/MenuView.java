
import java.util.Scanner;

public class MenuView {

    private final Scanner scanner;

    private final AlunoView alunoView;
    private final ProfessorView professorView;
    private final DisciplinaView disciplinaView;
    private final AvaliacaoView avaliacaoView;
    private final BoletimView boletimView;

    public MenuView() {
        scanner = new Scanner(System.in);

        alunoView = new AlunoView();
        professorView = new ProfessorView();
        disciplinaView = new DisciplinaView();
        avaliacaoView = new AvaliacaoView();
        boletimView = new BoletimView();
    }

    public void exibirMenu() {

        int opcao = -1;

        do {
            System.out.println("\n===== SISTEMA ESCOLAR =====");
            System.out.println("1 - Alunos");
            System.out.println("2 - Professores");
            System.out.println("3 - Disciplinas");
            System.out.println("4 - Avaliações");
            System.out.println("5 - Boletim");
            System.out.println("0 - Sair");
            System.out.print("Escolha uma opção: ");

            if (!scanner.hasNextInt()) {
                System.out.println("Digite uma opção válida.");
                scanner.nextLine();
                continue;
            }

            opcao = scanner.nextInt();

            switch (opcao) {
                case 1:
                    alunoView.exibirMenu();
                    break;

                case 2:
                    professorView.exibirMenu();
                    break;

                case 3:
                    disciplinaView.exibirMenu();
                    break;

                case 4:
                    avaliacaoView.exibirMenu();
                    break;

                case 5:
                    boletimView.exibirBoletim();
                    break;

                case 0:
                    System.out.println("Encerrando o sistema...");
                    break;

                default:
                    System.out.println("Opção inválida.");
            }

        } while (opcao != 0);
    }
}
