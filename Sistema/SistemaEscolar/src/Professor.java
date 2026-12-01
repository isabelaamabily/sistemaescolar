
public class Professor {

    private int idProfessor;
    private String nome;
    private String titulacao;
    private int cargaHoraria;

    public Professor() {
    }

    public Professor(int idProfessor, String nome,
                     String titulacao, int cargaHoraria) {
        this.idProfessor = idProfessor;
        this.nome = nome;
        this.titulacao = titulacao;
        this.cargaHoraria = cargaHoraria;
    }

    public int getIdProfessor() {
        return idProfessor;
    }

    public void setIdProfessor(int idProfessor) {
        this.idProfessor = idProfessor;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getTitulacao() {
        return titulacao;
    }

    public void setTitulacao(String titulacao) {
        this.titulacao = titulacao;
    }

    public int getCargaHoraria() {
        return cargaHoraria;
    }

    public void setCargaHoraria(int cargaHoraria) {
        this.cargaHoraria = cargaHoraria;
    }
}
